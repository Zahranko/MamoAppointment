namespace CRMS.Data.DTOs.Cases;

public class CaseStatsDto
{
    public int SuccessCount { get; set; }
    public int FailedCount { get; set; }
    public int WaitingInCount { get; set; }
    public List<ProcedureStatDto> ProcedureCounts { get; set; } = [];
}

public class ProcedureStatDto
{
    public string Name { get; set; } = "";
    public int Count { get; set; }
}
