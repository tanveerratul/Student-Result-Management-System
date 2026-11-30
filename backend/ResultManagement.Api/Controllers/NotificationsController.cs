using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ResultManagement.Api.Data;
using ResultManagement.Api.Models;

namespace ResultManagement.Api.Controllers;

public record NotificationDto(int Id, string Message, DateTime CreatedAtUtc, bool IsRead);
public record NotificationListDto(int UnreadCount, List<NotificationDto> Items);

[ApiController]
[Route("api/notifications")]
[Authorize(Roles = Roles.Student)]
public class NotificationsController : ControllerBase
{
    private readonly AppDbContext _db;

    public NotificationsController(AppDbContext db) => _db = db;

    // The user comes from the token, never from the address
    private int? CurrentUserId() =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    [HttpGet]
    public async Task<ActionResult<NotificationListDto>> GetMine()
    {
        if (CurrentUserId() is not int userId) return Unauthorized();

        var items = await _db.Notifications
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAtUtc)
            .Take(20)
            .Select(n => new NotificationDto(n.Id, n.Message, n.CreatedAtUtc, n.IsRead))
            .ToListAsync();

        var unread = await _db.Notifications.CountAsync(n => n.UserId == userId && !n.IsRead);

        return new NotificationListDto(unread, items);
    }

    [HttpPost("{id:int}/read")]
    public async Task<IActionResult> MarkRead(int id)
    {
        if (CurrentUserId() is not int userId) return Unauthorized();

        var notification = await _db.Notifications
            .FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId);
        if (notification is null) return NotFound();

        notification.IsRead = true;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        if (CurrentUserId() is not int userId) return Unauthorized();

        await _db.Notifications
            .Where(n => n.UserId == userId && !n.IsRead)
            .ExecuteUpdateAsync(s => s.SetProperty(n => n.IsRead, true));

        return NoContent();
    }
}