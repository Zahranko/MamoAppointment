using System.Security.Claims;
using CRMS.Data.DTOs.Cases;
using CRMS.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMS.Controllers;

[ApiController]
[Route("api/cases")]
[Authorize]
public class CasesController : ControllerBase
{
    private readonly ICaseService _caseService;

    public CasesController(ICaseService caseService)
    {
        _caseService = caseService;
    }

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string CurrentUsername => User.FindFirstValue(ClaimTypes.Name)!;

    [HttpPost]
    public Task<ActionResult<CaseDto>> Create(CreateCaseDto request) =>
        Run(() => _caseService.CreateAsync(request, CurrentUserId));

    [HttpGet("mine")]
    public async Task<ActionResult<List<CaseDto>>> GetMine() =>
        Ok(await _caseService.GetMineAsync(CurrentUserId));

    [HttpGet("forwarded-to-me")]
    public async Task<ActionResult<List<CaseDto>>> GetForwardedToMe() =>
        Ok(await _caseService.GetForwardedToMeAsync(CurrentUserId));

    [HttpGet("forwarded-by-me")]
    public async Task<ActionResult<List<CaseDto>>> GetForwardedByMe() =>
        Ok(await _caseService.GetForwardedByMeAsync(CurrentUserId));

    [HttpGet("assignable-users")]
    public async Task<ActionResult<List<AssignableUserDto>>> GetAssignableUsers() =>
        Ok(await _caseService.GetAssignableUsersAsync(CurrentUserId));

    [HttpGet("export")]
    public async Task<ActionResult<List<CaseExportDto>>> Export(
        [FromQuery] string? month = null,
        [FromQuery] string? from = null,
        [FromQuery] string? to = null)
    {
        // Range mode: explicit from/to dates take precedence over month.
        if (from != null || to != null)
        {
            var fmt = System.Globalization.CultureInfo.InvariantCulture;
            if (!DateTime.TryParseExact(from ?? "2000-01-01", "yyyy-MM-dd", fmt, System.Globalization.DateTimeStyles.None, out var dtFrom) ||
                !DateTime.TryParseExact(to ?? DateTime.Now.ToString("yyyy-MM-dd"), "yyyy-MM-dd", fmt, System.Globalization.DateTimeStyles.None, out var dtTo))
                return BadRequest(new { message = "INVALID_DATE_RANGE" });

            return Ok(await _caseService.GetRangeExportAsync(dtFrom, dtTo));
        }

        var m = month ?? DateTime.Now.ToString("yyyy-MM");
        try { return Ok(await _caseService.GetMonthExportAsync(m)); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPost("{id:int}/assign")]
    public async Task<IActionResult> Assign(int id)
    {
        try { await _caseService.AssignCaseAsync(id, CurrentUserId); return NoContent(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }

    [HttpPost("{id:int}/waiting-in")]
    public async Task<IActionResult> SetWaitingIn(int id)
    {
        try { await _caseService.SetWaitingInAsync(id, CurrentUserId); return NoContent(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }

    [HttpGet("stats")]
    public async Task<ActionResult<CaseStatsDto>> GetStats([FromQuery] string? month = null)
    {
        DateTime? from = null, to = null;
        if (month is not null &&
            DateTime.TryParseExact(month, "yyyy-MM",
                System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None, out var m))
        {
            from = m;
            to   = m.AddMonths(1);
        }
        return Ok(await _caseService.GetStatsAsync(from, to));
    }

    [HttpGet("calendar")]
    public async Task<ActionResult<List<CalendarSlotDto>>> GetForDay([FromQuery] DateTime date) =>
        Ok(await _caseService.GetForDayAsync(date));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CaseDetailDto>> GetById(int id)
    {
        var detail = await _caseService.GetDetailAsync(id);
        return detail is null ? NotFound() : Ok(detail);
    }

    [HttpPost("{id:int}/forward")]
    public Task<ActionResult<CaseDetailDto>> Forward(int id, ForwardCaseDto request) =>
        Run(() => _caseService.ForwardAsync(id, CurrentUserId, CurrentUsername, request.ToUserId));

    [HttpPost("{id:int}/follow-up")]
    public Task<ActionResult<CaseDetailDto>> FollowUp(int id, FollowUpDto request) =>
        Run(() => _caseService.FollowUpAsync(id, CurrentUserId, request));

    private async Task<ActionResult<T>> Run<T>(Func<Task<T>> action)
    {
        try
        {
            return Ok(await action());
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }
}
