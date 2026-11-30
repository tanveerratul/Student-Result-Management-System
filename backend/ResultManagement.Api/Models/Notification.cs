using System.ComponentModel.DataAnnotations;

namespace ResultManagement.Api.Models;

public class Notification
{
    public int Id { get; set; }
    public int UserId { get; set; }

    [MaxLength(500)]
    public string Message { get; set; } = string.Empty;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public bool IsRead { get; set; }

    public User User { get; set; } = null!;
}