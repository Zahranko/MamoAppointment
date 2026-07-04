using CRMS.Data.DTOs.SessionDurations;
using CRMS.Data.Models;
using CRMS.Repository.Interfaces;
using CRMS.Services.Interfaces;

namespace CRMS.Services.Imps;

public class SessionDurationService : ISessionDurationService
{
    private readonly ISessionDurationRepository _sessionDurationRepository;

    public SessionDurationService(ISessionDurationRepository sessionDurationRepository)
    {
        _sessionDurationRepository = sessionDurationRepository;
    }

    public async Task<List<SessionDurationDto>> GetAllAsync() =>
        (await _sessionDurationRepository.GetAllAsync()).Select(ToDto).ToList();

    public async Task<List<SessionDurationDto>> GetActiveAsync() =>
        (await _sessionDurationRepository.GetActiveAsync()).Select(ToDto).ToList();

    public async Task<SessionDurationDto> CreateAsync(SaveSessionDurationDto request)
    {
        if (await _sessionDurationRepository.ExistsByMinutesAsync(request.Minutes))
        {
            throw new InvalidOperationException("SESSION_DURATION_EXISTS");
        }

        var sessionDuration = new SessionDuration { Minutes = request.Minutes };
        await _sessionDurationRepository.AddAsync(sessionDuration);

        return ToDto(sessionDuration);
    }

    public async Task<SessionDurationDto?> UpdateAsync(int id, SaveSessionDurationDto request)
    {
        var sessionDuration = await _sessionDurationRepository.GetByIdAsync(id);
        if (sessionDuration is null)
        {
            return null;
        }

        if (await _sessionDurationRepository.ExistsByMinutesAsync(request.Minutes, excludingId: id))
        {
            throw new InvalidOperationException("SESSION_DURATION_EXISTS");
        }

        sessionDuration.Minutes = request.Minutes;
        await _sessionDurationRepository.SaveChangesAsync();

        return ToDto(sessionDuration);
    }

    public async Task<bool> SetActiveAsync(int id, bool isActive)
    {
        var sessionDuration = await _sessionDurationRepository.GetByIdAsync(id);
        if (sessionDuration is null)
        {
            return false;
        }

        sessionDuration.IsActive = isActive;
        await _sessionDurationRepository.SaveChangesAsync();

        return true;
    }

    private static SessionDurationDto ToDto(SessionDuration sessionDuration) => new()
    {
        Id = sessionDuration.Id,
        Minutes = sessionDuration.Minutes,
        IsActive = sessionDuration.IsActive
    };
}
