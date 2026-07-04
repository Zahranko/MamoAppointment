namespace CRMS.Data.DTOs.Cases;

public class CaseExportDto
{
    public int Id { get; set; }
    public string PatientName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Status { get; set; } = "";
    public string? Procedure { get; set; }
    public DateTime? AppointmentDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public string Description { get; set; } = "";
    public List<FollowUpExportDto> FollowUps { get; set; } = [];
}

public class FollowUpExportDto
{
    public string? Note { get; set; }
    public DateTime Date { get; set; }
    public string? ResultingStatus { get; set; }
}
