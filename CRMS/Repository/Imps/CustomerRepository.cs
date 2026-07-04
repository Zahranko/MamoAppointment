using CRMS.Data.DBContext;
using CRMS.Data.DTOs.Cases;
using CRMS.Data.Models;
using CRMS.Repository.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace CRMS.Repository.Imps;

public class CustomerRepository : ICustomerRepository
{
    private readonly AppDbContext _context;

    public CustomerRepository(AppDbContext context)
    {
        _context = context;
    }

    // Shared eager-load shape for case views.
    private IQueryable<Customer> WithCaseIncludes() =>
        _context.Customers
            .Include(c => c.Department)
            .Include(c => c.Procedure)
            .Include(c => c.SessionDuration)
            .Include(c => c.CreatedBy)
            .Include(c => c.AssignedTo)
            .Include(c => c.ForwardedBy);

    public async Task AddAsync(Customer customer)
    {
        _context.Customers.Add(customer);
        await _context.SaveChangesAsync();
    }

    public Task<Customer?> GetByIdAsync(int id) =>
        WithCaseIncludes().FirstOrDefaultAsync(c => c.Id == id);

    // Cases I created and still hold (not forwarded in from anyone).
    public Task<List<Customer>> GetMineAsync(int userId) =>
        WithCaseIncludes()
            .Where(c => c.AssignedToUserId == userId && c.ForwardedByUserId == null)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

    // Cases currently owned by me that arrived via a forward.
    public Task<List<Customer>> GetForwardedToMeAsync(int userId) =>
        WithCaseIncludes()
            .Where(c => c.AssignedToUserId == userId && c.ForwardedByUserId != null)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

    public async Task<List<Customer>> GetForwardedByAsync(int userId)
    {
        var ids = await _context.CaseActions
            .Where(a => a.Type == CaseActionType.Forwarded && a.ActorUserId == userId)
            .Select(a => a.CustomerId)
            .Distinct()
            .ToListAsync();

        return await WithCaseIncludes()
            .Where(c => ids.Contains(c.Id))
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();
    }

    // All cases booked into a slot on the given calendar day, for the day-grid view.
    public Task<List<Customer>> GetBookedOnDayAsync(DateTime day)
    {
        var dayStart = day.Date;
        var dayEnd = dayStart.AddDays(1);

        return WithCaseIncludes()
            .Where(c => c.AppointmentDate != null && c.AppointmentDate >= dayStart && c.AppointmentDate < dayEnd)
            .OrderBy(c => c.AppointmentDate)
            .ToListAsync();
    }

    // Only active (Pending) bookings can conflict — Success/Failed cases no longer
    // hold their slot. Scoped to the requested day since sessions never span midnight.
    public async Task<bool> HasOverlapAsync(DateTime start, DateTime end, int roomNumber, int? excludingCaseId = null)
    {
        var dayStart = start.Date;
        var dayEnd = dayStart.AddDays(1);

        var candidates = await _context.Customers
            .Include(c => c.SessionDuration)
            .Where(c => c.Status == CustomerStatus.Pending
                && c.RoomNumber == roomNumber
                && c.AppointmentDate != null
                && c.SessionDurationId != null
                && c.AppointmentDate >= dayStart && c.AppointmentDate < dayEnd
                && (excludingCaseId == null || c.Id != excludingCaseId))
            .ToListAsync();

        return candidates.Any(c =>
        {
            var slotStart = c.AppointmentDate!.Value;
            var slotEnd = slotStart.AddMinutes(c.SessionDuration!.Minutes);
            return slotStart < end && slotEnd > start;
        });
    }

    public async Task<CaseStatsDto> GetStatsAsync(DateTime? from = null, DateTime? to = null)
    {
        var q = _context.Customers.AsQueryable();
        if (from.HasValue) q = q.Where(c => c.CreatedAt >= from.Value);
        if (to.HasValue)   q = q.Where(c => c.CreatedAt < to.Value);

        var successCount   = await q.CountAsync(c => c.Status == CustomerStatus.Success);
        var failedCount    = await q.CountAsync(c => c.Status == CustomerStatus.Failed);
        var waitingInCount = await _context.Customers.CountAsync(c => c.Status == CustomerStatus.WaitingIn);

        var procedureCounts = await q
            .Where(c => c.ProcedureId != null)
            .GroupBy(c => c.Procedure!.Name)
            .Select(g => new ProcedureStatDto { Name = g.Key, Count = g.Count() })
            .OrderByDescending(g => g.Count)
            .ToListAsync();

        return new CaseStatsDto
        {
            SuccessCount = successCount,
            FailedCount = failedCount,
            WaitingInCount = waitingInCount,
            ProcedureCounts = procedureCounts
        };
    }

    public async Task<List<CaseExportDto>> GetCasesForExportAsync(DateTime from, DateTime to)
    {
        var cases = await _context.Customers
            .Include(c => c.Procedure)
            .Where(c => c.CreatedAt >= from && c.CreatedAt < to)
            .OrderBy(c => c.Id)
            .ToListAsync();

        var caseIds = cases.Select(c => c.Id).ToList();

        var actions = await _context.CaseActions
            .Where(a => caseIds.Contains(a.CustomerId) && a.Type == CaseActionType.FollowUp)
            .OrderBy(a => a.CreatedAt)
            .ToListAsync();

        var byCase = actions.GroupBy(a => a.CustomerId)
            .ToDictionary(g => g.Key, g => g.ToList());

        return cases.Select(c =>
        {
            var followUps = (byCase.TryGetValue(c.Id, out var list) ? list : [])
                .Select(a => new FollowUpExportDto
                {
                    Note           = a.Note,
                    Date           = a.ActionDate ?? a.CreatedAt,
                    ResultingStatus = a.ResultingStatus?.ToString()
                }).ToList();

            return new CaseExportDto
            {
                Id              = c.Id,
                PatientName     = c.Name,
                Phone           = $"{c.PhoneCountryCode} {c.PhoneNumber}",
                Status          = c.Status.ToString(),
                Procedure       = c.Procedure?.Name,
                AppointmentDate = c.AppointmentDate,
                CreatedAt       = c.CreatedAt,
                Description     = c.Description,
                FollowUps       = followUps
            };
        }).ToList();
    }

    public Task SaveChangesAsync() => _context.SaveChangesAsync();
}
