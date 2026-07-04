using CRMS.Data.DTOs.Doctors;
using CRMS.Data.Models;
using CRMS.Repository.Interfaces;
using CRMS.Services.Interfaces;

namespace CRMS.Services.Imps;

public class DoctorService : IDoctorService
{
    private readonly IDoctorRepository _doctorRepository;
    private readonly IDepartmentRepository _departmentRepository;

    public DoctorService(IDoctorRepository doctorRepository, IDepartmentRepository departmentRepository)
    {
        _doctorRepository = doctorRepository;
        _departmentRepository = departmentRepository;
    }

    public async Task<List<DoctorDto>> GetAllAsync() =>
        (await _doctorRepository.GetAllAsync()).Select(ToDto).ToList();

    public async Task<List<DoctorDto>> GetActiveAsync() =>
        (await _doctorRepository.GetActiveAsync()).Select(ToDto).ToList();

    public async Task<DoctorDto> CreateAsync(SaveDoctorDto request)
    {
        var department = await EnsureDepartment(request.DepartmentId);

        if (await _doctorRepository.ExistsByNameAsync(request.Name, request.DepartmentId))
        {
            throw new InvalidOperationException("A doctor with this name already exists in that department.");
        }

        var doctor = new Doctor { Name = request.Name, DepartmentId = department.Id };
        await _doctorRepository.AddAsync(doctor);

        doctor.Department = department;
        return ToDto(doctor);
    }

    public async Task<DoctorDto?> UpdateAsync(int id, SaveDoctorDto request)
    {
        var doctor = await _doctorRepository.GetByIdAsync(id);
        if (doctor is null)
        {
            return null;
        }

        var department = await EnsureDepartment(request.DepartmentId);

        if (await _doctorRepository.ExistsByNameAsync(request.Name, request.DepartmentId, excludingId: id))
        {
            throw new InvalidOperationException("A doctor with this name already exists in that department.");
        }

        doctor.Name = request.Name;
        doctor.DepartmentId = department.Id;
        doctor.Department = department;
        await _doctorRepository.SaveChangesAsync();

        return ToDto(doctor);
    }

    public async Task<bool> SetActiveAsync(int id, bool isActive)
    {
        var doctor = await _doctorRepository.GetByIdAsync(id);
        if (doctor is null)
        {
            return false;
        }

        doctor.IsActive = isActive;
        await _doctorRepository.SaveChangesAsync();

        return true;
    }

    private async Task<Department> EnsureDepartment(int departmentId)
    {
        var department = await _departmentRepository.GetByIdAsync(departmentId);
        if (department is null || !department.IsActive)
        {
            throw new InvalidOperationException("Please select a valid department.");
        }
        return department;
    }

    private static DoctorDto ToDto(Doctor doctor) => new()
    {
        Id = doctor.Id,
        Name = doctor.Name,
        DepartmentId = doctor.DepartmentId,
        DepartmentName = doctor.Department?.Name ?? string.Empty,
        IsActive = doctor.IsActive
    };
}
