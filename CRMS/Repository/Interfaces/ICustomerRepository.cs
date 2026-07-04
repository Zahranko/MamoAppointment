using CRMS.Data.DTOs.Cases;
using CRMS.Data.Models;

namespace CRMS.Repository.Interfaces;

public interface ICustomerRepository
{
    Task AddAsync(Customer customer);
    Task<Customer?> GetByIdAsync(int id);
    Task<List<Customer>> GetMineAsync(int userId);
    Task<List<Customer>> GetForwardedToMeAsync(int userId);
    Task<List<Customer>> GetForwardedByAsync(int userId);
    Task<List<Customer>> GetBookedOnDayAsync(DateTime day);
    Task<bool> HasOverlapAsync(DateTime start, DateTime end, int roomNumber, int? excludingCaseId = null);
    Task<CaseStatsDto> GetStatsAsync(DateTime? from = null, DateTime? to = null);
    Task<List<CaseExportDto>> GetCasesForExportAsync(DateTime from, DateTime to);
    Task SaveChangesAsync();
}
