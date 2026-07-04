namespace CRMS.Data.DTOs.Cases;

public class CaseDetailDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string PhoneCountryCode { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? Department { get; set; }
    public string? Procedure { get; set; }
    public int? SessionDurationMinutes { get; set; }
    public DateTime? AppointmentDate { get; set; }
    public string? ForwardingDoctorName { get; set; }
    public string? ReceivingDoctorName { get; set; }
    public string? CreatedByUsername { get; set; }
    public string? AssignedToUsername { get; set; }
    public string? ForwardedByUsername { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<CaseActionDto> History { get; set; } = new();
}
