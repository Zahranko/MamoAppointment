using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CRMS.Migrations
{
    /// <inheritdoc />
    public partial class RemoveReferralSource : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Customers_ReferralSources_ReferralSourceId",
                table: "Customers");

            migrationBuilder.DropTable(
                name: "ReferralSources");

            migrationBuilder.DropIndex(
                name: "IX_Customers_ReferralSourceId",
                table: "Customers");

            migrationBuilder.DropColumn(
                name: "ReferralSourceId",
                table: "Customers");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ReferralSourceId",
                table: "Customers",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "ReferralSources",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ReferralSources", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Customers_ReferralSourceId",
                table: "Customers",
                column: "ReferralSourceId");

            migrationBuilder.AddForeignKey(
                name: "FK_Customers_ReferralSources_ReferralSourceId",
                table: "Customers",
                column: "ReferralSourceId",
                principalTable: "ReferralSources",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
