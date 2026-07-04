namespace CRMS.Data.DTOs.Cases;

// Row shape for the case list pages / dashboard filter.
public class CaseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string PhoneCountryCode { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string? Department { get; set; }
    public string? Procedure { get; set; }
    public string? Description { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? AppointmentDate { get; set; }
    public string? CreatedByUsername { get; set; }
    public string? AssignedToUsername { get; set; }
    public DateTime CreatedAt { get; set; }
}
