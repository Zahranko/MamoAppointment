using System.ComponentModel.DataAnnotations;

namespace CRMS.Data.DTOs.SessionDurations;

public class SaveSessionDurationDto
{
    [Required, Range(1, 1440)]
    public int Minutes { get; set; }
}
