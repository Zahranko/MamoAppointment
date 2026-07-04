using CRMS.Data.DTOs.Cases;
using CRMS.Data.Models;
using CRMS.Repository.Interfaces;
using CRMS.Services.Interfaces;

namespace CRMS.Services.Imps;

public class CaseService : ICaseService
{
    private readonly ICustomerRepository _customerRepository;
    private readonly ICaseActionRepository _caseActionRepository;
    private readonly INotificationRepository _notificationRepository;
    private readonly IUserRepository _userRepository;
    private readonly IDepartmentRepository _departmentRepository;
    private readonly IProcedureRepository _procedureRepository;
    private readonly ISessionDurationRepository _sessionDurationRepository;

    public CaseService(
        ICustomerRepository customerRepository,
        ICaseActionRepository caseActionRepository,
        INotificationRepository notificationRepository,
        IUserRepository userRepository,
        IDepartmentRepository departmentRepository,
        IProcedureRepository procedureRepository,
        ISessionDurationRepository sessionDurationRepository)
    {
        _customerRepository = customerRepository;
        _caseActionRepository = caseActionRepository;
        _notificationRepository = notificationRepository;
        _userRepository = userRepository;
        _departmentRepository = departmentRepository;
        _procedureRepository = procedureRepository;
        _sessionDurationRepository = sessionDurationRepository;
    }

    public async Task<CaseDto> CreateAsync(CreateCaseDto request, int userId)
    {
        var customer = new Customer
        {
            Name = request.Name,
            PhoneCountryCode = request.PhoneCountryCode,
            PhoneNumber = request.PhoneNumber,
            Description = request.Description,
            Status = CustomerStatus.Pending,
            CreatedByUserId = userId,
            AssignedToUserId = userId
        };

        var action = new CaseAction
        {
            ActorUserId = userId,
            Type = CaseActionType.Created,
            ResultingStatus = CustomerStatus.Pending
        };

        // Booking is optional at creation — set only when created from a calendar slot.
        if (request.AppointmentDate.HasValue)
        {
            var (sessionDuration, procedure, department) = await ValidateBookingAsync(
                request.AppointmentDate.Value, request.SessionDurationId, request.ProcedureId, request.DepartmentId, excludingCaseId: null, roomNumber: request.RoomNumber);

            customer.AppointmentDate = request.AppointmentDate;
            customer.RoomNumber = request.RoomNumber;
            customer.SessionDurationId = sessionDuration.Id;
            customer.ProcedureId = procedure?.Id;
            customer.DepartmentId = department?.Id;
            customer.ForwardingDoctorName = NormalizeOrNull(request.ForwardingDoctorName);
            customer.ReceivingDoctorName = NormalizeOrNull(request.ReceivingDoctorName);

            action.ActionDate = request.AppointmentDate;
            action.SessionDurationId = sessionDuration.Id;
            action.ProcedureId = procedure?.Id;
            action.DepartmentId = department?.Id;
        }
        else
        {
            action.ActionDate = customer.CreatedAt;
        }

        await _customerRepository.AddAsync(customer);

        action.CustomerId = customer.Id;
        _caseActionRepository.Add(action);
        await _customerRepository.SaveChangesAsync();

        return ToDto((await _customerRepository.GetByIdAsync(customer.Id))!);
    }

    public async Task<List<CaseDto>> GetMineAsync(int userId) =>
        (await _customerRepository.GetMineAsync(userId)).Select(ToDto).ToList();

    public async Task<List<CaseDto>> GetForwardedToMeAsync(int userId) =>
        (await _customerRepository.GetForwardedToMeAsync(userId)).Select(ToDto).ToList();

    public async Task<List<CaseDto>> GetForwardedByMeAsync(int userId) =>
        (await _customerRepository.GetForwardedByAsync(userId)).Select(ToDto).ToList();

    public async Task<CaseDetailDto?> GetDetailAsync(int caseId)
    {
        var customer = await _customerRepository.GetByIdAsync(caseId);
        return customer is null ? null : await ToDetailDto(customer);
    }

    public async Task<List<AssignableUserDto>> GetAssignableUsersAsync(int currentUserId) =>
        (await _userRepository.GetAllAsync())
            .Where(u => u.IsActive && u.Id != currentUserId)
            .Select(u => new AssignableUserDto { Id = u.Id, Username = u.Username, Role = u.Role.ToString() })
            .ToList();

    public Task<CaseStatsDto> GetStatsAsync(DateTime? from = null, DateTime? to = null) =>
        _customerRepository.GetStatsAsync(from, to);

    public async Task<List<CaseExportDto>> GetMonthExportAsync(string month)
    {
        if (!DateTime.TryParseExact(month, "yyyy-MM",
                System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None, out var m))
            throw new InvalidOperationException("INVALID_MONTH");
        return await _customerRepository.GetCasesForExportAsync(m, m.AddMonths(1));
    }

    public Task<List<CaseExportDto>> GetRangeExportAsync(DateTime from, DateTime to) =>
        _customerRepository.GetCasesForExportAsync(from, to.AddDays(1)); // to is inclusive

    public async Task AssignCaseAsync(int caseId, int actorUserId)
    {
        var customer = await _customerRepository.GetByIdAsync(caseId)
            ?? throw new InvalidOperationException("CASE_NOT_FOUND");

        if (customer.AssignedToUserId != actorUserId)
            throw new InvalidOperationException("NOT_CASE_OWNER");

        customer.Status = CustomerStatus.WaitingIn;

        _caseActionRepository.Add(new CaseAction
        {
            CustomerId   = caseId,
            ActorUserId  = actorUserId,
            Type         = CaseActionType.Assigned,
            CreatedAt    = DateTime.Now
        });

        await _customerRepository.SaveChangesAsync();
    }

    public async Task SetWaitingInAsync(int caseId, int actorUserId)
    {
        var customer = await _customerRepository.GetByIdAsync(caseId)
            ?? throw new InvalidOperationException("CASE_NOT_FOUND");

        if (customer.AssignedToUserId != actorUserId)
            throw new InvalidOperationException("NOT_CASE_OWNER");

        customer.Status = CustomerStatus.WaitingIn;
        await _customerRepository.SaveChangesAsync();
    }

    public async Task<List<CalendarSlotDto>> GetForDayAsync(DateTime day) =>
        (await _customerRepository.GetBookedOnDayAsync(day))
            .Where(c => c.AppointmentDate.HasValue && c.SessionDuration is not null)
            .Select(c => new CalendarSlotDto
            {
                Id = c.Id,
                Name = c.Name,
                AppointmentDate = c.AppointmentDate!.Value,
                DurationMinutes = c.SessionDuration!.Minutes,
                Status = c.Status.ToString(),
                DepartmentId = c.DepartmentId,
                Department = c.Department?.Name,
                Description = c.Description,
                RoomNumber = c.RoomNumber
            })
            .ToList();

    public async Task<CaseDetailDto> ForwardAsync(int caseId, int userId, string actorUsername, int toUserId)
    {
        var customer = await GetCaseOrThrow(caseId);
        EnsureOwner(customer, userId);

        if (toUserId == userId)
        {
            throw new InvalidOperationException("CANNOT_FORWARD_SELF");
        }

        var recipient = await _userRepository.GetByIdAsync(toUserId);
        if (recipient is null || !recipient.IsActive)
        {
            throw new InvalidOperationException("INVALID_FORWARD_TARGET");
        }

        customer.AssignedToUserId = recipient.Id;
        customer.ForwardedByUserId = userId;

        _caseActionRepository.Add(new CaseAction
        {
            CustomerId = customer.Id,
            ActorUserId = userId,
            TargetUserId = recipient.Id,
            Type = CaseActionType.Forwarded,
            ActionDate = DateTime.Now
        });
        _notificationRepository.Add(new Notification
        {
            UserId = recipient.Id,
            CustomerId = customer.Id,
            Type = NotificationType.CaseForwarded,
            Message = $"{actorUsername} forwarded a case to you: {customer.Name}"
        });
        await _customerRepository.SaveChangesAsync();

        return await ReloadDetail(customer.Id);
    }

    public async Task<CaseDetailDto> FollowUpAsync(int caseId, int userId, FollowUpDto request)
    {
        var customer = await GetCaseOrThrow(caseId);
        EnsureOwner(customer, userId);

        var action = new CaseAction
        {
            CustomerId = customer.Id,
            ActorUserId = userId,
            Type = CaseActionType.FollowUp,
            ResultingStatus = request.Status,
            Note = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim()
        };

        if (request.Status == CustomerStatus.Pending)
        {
            // The only action that takes time here — it reschedules the booked slot.
            if (string.IsNullOrWhiteSpace(request.Notes))
            {
                throw new InvalidOperationException("FOLLOWUP_REASON_REQUIRED");
            }

            if (request.AppointmentDate is null || request.AppointmentDate == default)
            {
                throw new InvalidOperationException("APPOINTMENT_DATE_REQUIRED");
            }

            var room = request.RoomNumber ?? customer.RoomNumber;
            var (sessionDuration, procedure, department) = await ValidateBookingAsync(
                request.AppointmentDate.Value, request.SessionDurationId, request.ProcedureId, request.DepartmentId, excludingCaseId: customer.Id, roomNumber: room);

            customer.AppointmentDate = request.AppointmentDate;
            customer.RoomNumber = room;
            customer.SessionDurationId = sessionDuration.Id;
            if (procedure is not null) customer.ProcedureId = procedure.Id;
            if (department is not null) customer.DepartmentId = department.Id;
            if (!string.IsNullOrWhiteSpace(request.ForwardingDoctorName)) customer.ForwardingDoctorName = request.ForwardingDoctorName.Trim();
            if (!string.IsNullOrWhiteSpace(request.ReceivingDoctorName)) customer.ReceivingDoctorName = request.ReceivingDoctorName.Trim();

            action.ActionDate = request.AppointmentDate;
            action.SessionDurationId = sessionDuration.Id;
            action.ProcedureId = procedure?.Id ?? customer.ProcedureId;
            action.DepartmentId = department?.Id ?? customer.DepartmentId;
        }
        else if (request.Status == CustomerStatus.Failed)
        {
            if (string.IsNullOrWhiteSpace(request.Notes))
            {
                throw new InvalidOperationException("FOLLOWUP_REASON_REQUIRED");
            }

            action.ActionDate = DateTime.Now;
        }
        else if (request.Status == CustomerStatus.Waiting)
        {
            // Phone Call — date/time is optional; when provided, update the appointment.
            if (request.AppointmentDate.HasValue)
                customer.AppointmentDate = request.AppointmentDate;
            action.ActionDate = request.AppointmentDate ?? DateTime.Now;
        }
        else
        {
            // Success — terminal, nothing further required.
            action.ActionDate = DateTime.Now;
        }

        customer.Status = request.Status;
        _caseActionRepository.Add(action);
        await _customerRepository.SaveChangesAsync();

        return await ReloadDetail(customer.Id);
    }

    private async Task<(SessionDuration SessionDuration, Procedure? Procedure, Department? Department)> ValidateBookingAsync(
        DateTime appointmentDate, int? sessionDurationId, int? procedureId, int? departmentId, int? excludingCaseId, int roomNumber = 1)
    {
        var sessionDuration = await _sessionDurationRepository.GetByIdAsync(sessionDurationId ?? 0);
        if (sessionDuration is null || !sessionDuration.IsActive)
        {
            throw new InvalidOperationException("INVALID_DURATION");
        }

        Procedure? procedure = null;
        if (procedureId.HasValue)
        {
            procedure = await _procedureRepository.GetByIdAsync(procedureId.Value);
            if (procedure is null || !procedure.IsActive)
            {
                throw new InvalidOperationException("INVALID_PROCEDURE");
            }
        }

        Department? department = null;
        if (departmentId.HasValue)
        {
            department = await _departmentRepository.GetByIdAsync(departmentId.Value);
            if (department is null || !department.IsActive)
            {
                throw new InvalidOperationException("INVALID_DEPARTMENT");
            }
        }

        var end = appointmentDate.AddMinutes(sessionDuration.Minutes);
        if (await _customerRepository.HasOverlapAsync(appointmentDate, end, roomNumber, excludingCaseId))
        {
            throw new InvalidOperationException("SLOT_TAKEN");
        }

        return (sessionDuration, procedure, department);
    }

    private static string? NormalizeOrNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private async Task<Customer> GetCaseOrThrow(int caseId)
    {
        var customer = await _customerRepository.GetByIdAsync(caseId);
        if (customer is null)
        {
            throw new InvalidOperationException("CASE_NOT_FOUND");
        }
        return customer;
    }

    private static void EnsureOwner(Customer customer, int userId)
    {
        if (customer.AssignedToUserId != userId)
        {
            throw new InvalidOperationException("NOT_CASE_OWNER");
        }
    }

    private async Task<CaseDetailDto> ReloadDetail(int caseId)
    {
        var customer = await _customerRepository.GetByIdAsync(caseId);
        return await ToDetailDto(customer!);
    }

    private static CaseDto ToDto(Customer customer) => new()
    {
        Id = customer.Id,
        Name = customer.Name,
        PhoneCountryCode = customer.PhoneCountryCode,
        PhoneNumber = customer.PhoneNumber,
        Department = customer.Department?.Name,
        Procedure = customer.Procedure?.Name,
        Description = customer.Description,
        Status = customer.Status.ToString(),
        AppointmentDate = customer.AppointmentDate,
        CreatedByUsername = customer.CreatedBy?.Username,
        AssignedToUsername = customer.AssignedTo?.Username,
        CreatedAt = customer.CreatedAt
    };

    private async Task<CaseDetailDto> ToDetailDto(Customer customer)
    {
        var history = await _caseActionRepository.GetByCustomerAsync(customer.Id);

        return new CaseDetailDto
        {
            Id = customer.Id,
            Name = customer.Name,
            PhoneCountryCode = customer.PhoneCountryCode,
            PhoneNumber = customer.PhoneNumber,
            Description = customer.Description,
            Status = customer.Status.ToString(),
            Department = customer.Department?.Name,
            Procedure = customer.Procedure?.Name,
            SessionDurationMinutes = customer.SessionDuration?.Minutes,
            AppointmentDate = customer.AppointmentDate,
            ForwardingDoctorName = customer.ForwardingDoctorName,
            ReceivingDoctorName = customer.ReceivingDoctorName,
            CreatedByUsername = customer.CreatedBy?.Username,
            AssignedToUsername = customer.AssignedTo?.Username,
            ForwardedByUsername = customer.ForwardedBy?.Username,
            CreatedAt = customer.CreatedAt,
            History = history.Select(a => new CaseActionDto
            {
                Id = a.Id,
                Type = a.Type.ToString(),
                ResultingStatus = a.ResultingStatus?.ToString(),
                ActorUsername = a.Actor?.Username,
                TargetUsername = a.Target?.Username,
                ActionDate = a.ActionDate,
                DepartmentName = a.Department?.Name,
                ProcedureName = a.Procedure?.Name,
                SessionDurationMinutes = a.SessionDuration?.Minutes,
                Note = a.Note,
                CreatedAt = a.CreatedAt
            }).ToList()
        };
    }
}
