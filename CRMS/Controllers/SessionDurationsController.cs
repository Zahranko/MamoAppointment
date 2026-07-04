using CRMS.Data.DTOs.SessionDurations;
using CRMS.Data.Models;
using CRMS.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMS.Controllers;

[ApiController]
[Route("api/session-durations")]
public class SessionDurationsController : ControllerBase
{
    private readonly ISessionDurationService _sessionDurationService;

    public SessionDurationsController(ISessionDurationService sessionDurationService)
    {
        _sessionDurationService = sessionDurationService;
    }

    [HttpGet]
    [Authorize]
    public async Task<ActionResult<List<SessionDurationDto>>> GetActive()
    {
        return Ok(await _sessionDurationService.GetActiveAsync());
    }

    [HttpGet("manage")]
    [Authorize(Roles = nameof(Role.Admin))]
    public async Task<ActionResult<List<SessionDurationDto>>> GetAll()
    {
        return Ok(await _sessionDurationService.GetAllAsync());
    }

    [HttpPost]
    [Authorize(Roles = nameof(Role.Admin))]
    public async Task<ActionResult<SessionDurationDto>> Create(SaveSessionDurationDto request)
    {
        try
        {
            var sessionDuration = await _sessionDurationService.CreateAsync(request);
            return CreatedAtAction(nameof(GetAll), sessionDuration);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    [Authorize(Roles = nameof(Role.Admin))]
    public async Task<ActionResult<SessionDurationDto>> Update(int id, SaveSessionDurationDto request)
    {
        try
        {
            var sessionDuration = await _sessionDurationService.UpdateAsync(id, request);
            return sessionDuration is null ? NotFound() : Ok(sessionDuration);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPatch("{id}/status")]
    [Authorize(Roles = nameof(Role.Admin))]
    public async Task<IActionResult> SetStatus(int id, UpdateSessionDurationStatusDto request)
    {
        var success = await _sessionDurationService.SetActiveAsync(id, request.IsActive);
        return success ? NoContent() : NotFound();
    }
}
