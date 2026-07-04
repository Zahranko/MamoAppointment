using System.ComponentModel.DataAnnotations;
using CRMS.Data.Models;

namespace CRMS.Data.DTOs.Cases;

// A follow-up sets the case to one of 3 outcomes. Pending is the only one that
// takes time/reason — it reschedules the booked slot (new date/duration) and
// requires a reason note. Failed requires a reason note but no slot change.
// Success is terminal and needs nothing further.
public class FollowUpDto
{
    [Required]
    public CustomerStatus Status { get; set; }

    [MaxLength(2000)]
    public string? Notes { get; set; }

    // Required when Status == Pending (the reschedule slot).
    public DateTime? AppointmentDate { get; set; }
    public int? RoomNumber { get; set; }
    public int? SessionDurationId { get; set; }
    public int? ProcedureId { get; set; }
    public int? DepartmentId { get; set; }

    [MaxLength(100)]
    public string? ForwardingDoctorName { get; set; }

    [MaxLength(100)]
    public string? ReceivingDoctorName { get; set; }
}
