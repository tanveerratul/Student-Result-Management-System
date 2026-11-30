using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ResultManagement.Api.Data;
using ResultManagement.Api.Models;
using ResultManagement.Api.Services;

namespace ResultManagement.Api.Controllers;

public record DashboardStatsDto(int TotalStudents, int TotalCourses, decimal AverageCgpa);
public record DivisionCountDto(string Division, int StudentCount);

[ApiController]
[Route("api/dashboard")]
[Authorize(Roles = Roles.Admin)]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _db;

    public DashboardController(AppDbContext db) => _db = db;

    [HttpGet("stats")]
    public async Task<DashboardStatsDto> Stats()
    {
        var totalStudents = await _db.Students.CountAsync();
        var totalCourses = await _db.Courses.CountAsync();

        // Grade point and credit of every published result
        var rows = await _db.Results
            .Select(r => new { r.Enrollment.StudentId, r.GradePoint, r.Enrollment.Course.Credit })
            .ToListAsync();

        // One GPA per student, then the average of those GPAs
        var gpas = rows
            .GroupBy(r => r.StudentId)
            .Select(g => GradeCalculator.CalculateGpa(
                g.Select(x => new CourseScore(x.GradePoint, x.Credit))))
            .ToList();

        var average = gpas.Count == 0
            ? 0m
            : Math.Round(gpas.Average(), 2, MidpointRounding.AwayFromZero);

        return new DashboardStatsDto(totalStudents, totalCourses, average);
    }

    [HttpGet("division-stats")]
    public async Task<List<DivisionCountDto>> DivisionStats()
    {
        var counts = await _db.Students
            .GroupBy(s => s.Division)
            .Select(g => new { Division = g.Key, Count = g.Count() })
            .ToListAsync();

        // Always return all 8 divisions, including those with 0 students
        return Divisions.All
            .Select(d => new DivisionCountDto(
                d, counts.FirstOrDefault(c => c.Division == d)?.Count ?? 0))
            .ToList();
    }
}