using CRMS.Data.DTOs.SessionDurations;

namespace CRMS.Services.Interfaces;

public interface ISessionDurationService
{
    Task<List<SessionDurationDto>> GetAllAsync();
    Task<List<SessionDurationDto>> GetActiveAsync();
    Task<SessionDurationDto> CreateAsync(SaveSessionDurationDto request);
    Task<SessionDurationDto?> UpdateAsync(int id, SaveSessionDurationDto request);
    Task<bool> SetActiveAsync(int id, bool isActive);
}
