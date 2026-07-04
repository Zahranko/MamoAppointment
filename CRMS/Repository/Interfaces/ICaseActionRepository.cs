using CRMS.Data.Models;

namespace CRMS.Repository.Interfaces;

public interface ICaseActionRepository
{
    // Add only — the owning service controls the single SaveChanges so the case
    // update, the timeline row, and any notification commit atomically.
    void Add(CaseAction action);
    Task<List<CaseAction>> GetByCustomerAsync(int customerId);
}
