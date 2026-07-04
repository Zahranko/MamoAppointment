using CRMS.Data.Models;

namespace CRMS.Repository.Interfaces;

public interface ISessionDurationRepository
{
    Task<SessionDuration?> GetByIdAsync(int id);
    Task<List<SessionDuration>> GetAllAsync();
    Task<List<SessionDuration>> GetActiveAsync();
    Task<bool> ExistsByMinutesAsync(int minutes, int? excludingId = null);
    Task AddAsync(SessionDuration sessionDuration);
    Task SaveChangesAsync();
}
