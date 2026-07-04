using CRMS.Data.DBContext;
using CRMS.Data.Models;
using CRMS.Repository.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace CRMS.Repository.Imps;

public class SessionDurationRepository : ISessionDurationRepository
{
    private readonly AppDbContext _context;

    public SessionDurationRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<SessionDuration?> GetByIdAsync(int id) =>
        _context.SessionDurations.FirstOrDefaultAsync(s => s.Id == id);

    public Task<List<SessionDuration>> GetAllAsync() =>
        _context.SessionDurations.OrderBy(s => s.Minutes).ToListAsync();

    public Task<List<SessionDuration>> GetActiveAsync() =>
        _context.SessionDurations.Where(s => s.IsActive).OrderBy(s => s.Minutes).ToListAsync();

    public Task<bool> ExistsByMinutesAsync(int minutes, int? excludingId = null) =>
        _context.SessionDurations.AnyAsync(s => s.Minutes == minutes && (excludingId == null || s.Id != excludingId));

    public async Task AddAsync(SessionDuration sessionDuration)
    {
        _context.SessionDurations.Add(sessionDuration);
        await _context.SaveChangesAsync();
    }

    public Task SaveChangesAsync() => _context.SaveChangesAsync();
}
