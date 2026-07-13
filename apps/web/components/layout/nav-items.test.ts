import { getVisibleNavItemsForRole } from "./nav-items";

describe("sidebar navigation visibility", () => {
  it("shows Users only for ADMIN", () => {
    const adminLabels = getVisibleNavItemsForRole("ADMIN").map((item) => item.label);
    const operatorLabels = getVisibleNavItemsForRole("OPERADOR").map((item) => item.label);
    const consultaLabels = getVisibleNavItemsForRole("CONSULTA").map((item) => item.label);

    expect(adminLabels).toContain("Users");
    expect(operatorLabels).not.toContain("Users");
    expect(consultaLabels).not.toContain("Users");
  });
});
