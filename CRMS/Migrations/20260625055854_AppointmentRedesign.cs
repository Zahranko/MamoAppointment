using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace CRMS.Migrations
{
    /// <inheritdoc />
    public partial class AppointmentRedesign : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_CaseActions_Doctors_DoctorId",
                table: "CaseActions");

            migrationBuilder.DropForeignKey(
                name: "FK_Customers_Doctors_DoctorId",
                table: "Customers");

            migrationBuilder.RenameColumn(
                name: "DoctorId",
                table: "Customers",
                newName: "SessionDurationId");

            migrationBuilder.RenameIndex(
                name: "IX_Customers_DoctorId",
                table: "Customers",
                newName: "IX_Customers_SessionDurationId");

            migrationBuilder.RenameColumn(
                name: "DoctorId",
                table: "CaseActions",
                newName: "SessionDurationId");

            migrationBuilder.RenameIndex(
                name: "IX_CaseActions_DoctorId",
                table: "CaseActions",
                newName: "IX_CaseActions_SessionDurationId");

            migrationBuilder.AddColumn<string>(
                name: "ForwardingDoctorName",
                table: "Customers",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ProcedureId",
                table: "Customers",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReceivingDoctorName",
                table: "Customers",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ProcedureId",
                table: "CaseActions",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Procedures",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Procedures", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SessionDurations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Minutes = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SessionDurations", x => x.Id);
                });

            migrationBuilder.InsertData(
                table: "SessionDurations",
                columns: new[] { "Id", "IsActive", "Minutes" },
                values: new object[,]
                {
                    { 1, true, 30 },
                    { 2, true, 60 },
                    { 3, true, 90 },
                    { 4, true, 120 }
                });

            migrationBuilder.CreateIndex(
                name: "IX_Customers_ProcedureId",
                table: "Customers",
                column: "ProcedureId");

            migrationBuilder.CreateIndex(
                name: "IX_CaseActions_ProcedureId",
                table: "CaseActions",
                column: "ProcedureId");

            migrationBuilder.AddForeignKey(
                name: "FK_CaseActions_Procedures_ProcedureId",
                table: "CaseActions",
                column: "ProcedureId",
                principalTable: "Procedures",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_CaseActions_SessionDurations_SessionDurationId",
                table: "CaseActions",
                column: "SessionDurationId",
                principalTable: "SessionDurations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Customers_Procedures_ProcedureId",
                table: "Customers",
                column: "ProcedureId",
                principalTable: "Procedures",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Customers_SessionDurations_SessionDurationId",
                table: "Customers",
                column: "SessionDurationId",
                principalTable: "SessionDurations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_CaseActions_Procedures_ProcedureId",
                table: "CaseActions");

            migrationBuilder.DropForeignKey(
                name: "FK_CaseActions_SessionDurations_SessionDurationId",
                table: "CaseActions");

            migrationBuilder.DropForeignKey(
                name: "FK_Customers_Procedures_ProcedureId",
                table: "Customers");

            migrationBuilder.DropForeignKey(
                name: "FK_Customers_SessionDurations_SessionDurationId",
                table: "Customers");

            migrationBuilder.DropTable(
                name: "Procedures");

            migrationBuilder.DropTable(
                name: "SessionDurations");

            migrationBuilder.DropIndex(
                name: "IX_Customers_ProcedureId",
                table: "Customers");

            migrationBuilder.DropIndex(
                name: "IX_CaseActions_ProcedureId",
                table: "CaseActions");

            migrationBuilder.DropColumn(
                name: "ForwardingDoctorName",
                table: "Customers");

            migrationBuilder.DropColumn(
                name: "ProcedureId",
                table: "Customers");

            migrationBuilder.DropColumn(
                name: "ReceivingDoctorName",
                table: "Customers");

            migrationBuilder.DropColumn(
                name: "ProcedureId",
                table: "CaseActions");

            migrationBuilder.RenameColumn(
                name: "SessionDurationId",
                table: "Customers",
                newName: "DoctorId");

            migrationBuilder.RenameIndex(
                name: "IX_Customers_SessionDurationId",
                table: "Customers",
                newName: "IX_Customers_DoctorId");

            migrationBuilder.RenameColumn(
                name: "SessionDurationId",
                table: "CaseActions",
                newName: "DoctorId");

            migrationBuilder.RenameIndex(
                name: "IX_CaseActions_SessionDurationId",
                table: "CaseActions",
                newName: "IX_CaseActions_DoctorId");

            migrationBuilder.AddForeignKey(
                name: "FK_CaseActions_Doctors_DoctorId",
                table: "CaseActions",
                column: "DoctorId",
                principalTable: "Doctors",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Customers_Doctors_DoctorId",
                table: "Customers",
                column: "DoctorId",
                principalTable: "Doctors",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
