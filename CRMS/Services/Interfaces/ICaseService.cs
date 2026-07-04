using CRMS.Data.DTOs.Cases;

namespace CRMS.Services.Interfaces;

public interface ICaseService
{
    Task<CaseDto> CreateAsync(CreateCaseDto request, int userId);
    Task<List<CaseDto>> GetMineAsync(int userId);
    Task<List<CaseDto>> GetForwardedToMeAsync(int userId);
    Task<List<CaseDto>> GetForwardedByMeAsync(int userId);
    Task<CaseDetailDto?> GetDetailAsync(int caseId);
    Task<List<AssignableUserDto>> GetAssignableUsersAsync(int currentUserId);
    Task<List<CalendarSlotDto>> GetForDayAsync(DateTime day);

    Task<CaseStatsDto> GetStatsAsync(DateTime? from = null, DateTime? to = null);
    Task<List<CaseExportDto>> GetMonthExportAsync(string month);
    Task<List<CaseExportDto>> GetRangeExportAsync(DateTime from, DateTime to);
    Task AssignCaseAsync(int caseId, int actorUserId);
    Task SetWaitingInAsync(int caseId, int actorUserId);
    Task<CaseDetailDto> ForwardAsync(int caseId, int userId, string actorUsername, int toUserId);
    Task<CaseDetailDto> FollowUpAsync(int caseId, int userId, FollowUpDto request);
}
