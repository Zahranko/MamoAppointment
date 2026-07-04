using System.ComponentModel.DataAnnotations;

namespace CRMS.Data.DTOs.Cases;

public class CreateCaseDto
{
    [Required, MinLength(2)]
    public string Name { get; set; } = string.Empty;

    [Required]
    public string PhoneCountryCode { get; set; } = string.Empty;

    [Required]
    public string PhoneNumber { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    // Optional booking — set when the case is created directly from a calendar slot.
    public DateTime? AppointmentDate { get; set; }
    public int RoomNumber { get; set; } = 1;
    public int? SessionDurationId { get; set; }
    public int? ProcedureId { get; set; }
    public int? DepartmentId { get; set; }

    [MaxLength(100)]
    public string? ForwardingDoctorName { get; set; }

    [MaxLength(100)]
    public string? ReceivingDoctorName { get; set; }
}
