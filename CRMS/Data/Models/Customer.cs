namespace CRMS.Data.Models;

// A "case" in the CRM — a patient appointment. Created by an employee (either via
// the plain new-case form, or by booking a calendar slot directly), moved around
// via Forward, and updated via Follow-up.
public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string PhoneCountryCode { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public CustomerStatus Status { get; set; } = CustomerStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.Now;

    // Who created the case, and who currently owns it (creator until forwarded).
    public int? CreatedByUserId { get; set; }
    public User? CreatedBy { get; set; }
    public int? AssignedToUserId { get; set; }
    public User? AssignedTo { get; set; }
    public int? ForwardedByUserId { get; set; }
    public User? ForwardedBy { get; set; }

    // Booking — set at creation (calendar slot) or moved by a Pending follow-up reschedule.
    public int? DepartmentId { get; set; }
    public Department? Department { get; set; }
    public int? ProcedureId { get; set; }
    public Procedure? Procedure { get; set; }
    public int? SessionDurationId { get; set; }
    public SessionDuration? SessionDuration { get; set; }
    public DateTime? AppointmentDate { get; set; }
    public string? ForwardingDoctorName { get; set; }
    public string? ReceivingDoctorName { get; set; }
    public int RoomNumber { get; set; } = 1;
}
