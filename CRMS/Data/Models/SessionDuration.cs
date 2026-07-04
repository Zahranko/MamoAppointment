namespace CRMS.Data.Models;

// The "time of session" lookup — admin-managed list of appointment durations, in minutes.
public class SessionDuration
{
    public int Id { get; set; }
    public int Minutes { get; set; }
    public bool IsActive { get; set; } = true;
}
