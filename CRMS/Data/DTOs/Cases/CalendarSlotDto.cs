namespace CRMS.Data.DTOs.Cases;

// One booked appointment block on the day calendar.
public class CalendarSlotDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime AppointmentDate { get; set; }
    public int DurationMinutes { get; set; }
    public string Status { get; set; } = string.Empty;
    public int? DepartmentId { get; set; }
    public string? Department { get; set; }
    public string? Description { get; set; }
    public int RoomNumber { get; set; } = 1;
}
