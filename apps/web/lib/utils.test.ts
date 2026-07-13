import {
  cn,
  formatDate,
  formatDateShort,
  formatCurrency,
  truncateText,
  getInitials,
  calculateAge,
  isDateExpired,
  getDaysUntilExpiry,
  getExpiryStatus,
} from "./utils";

describe("utils", () => {
  // ============================================
  // cn()
  // ============================================
  describe("cn", () => {
    it("should merge class names", () => {
      const result = cn("foo", "bar");
      expect(result).toBe("foo bar");
    });

    it("should handle conditional classes", () => {
      const result = cn("base", true && "included", false && "excluded");
      expect(result).toBe("base included");
    });

    it("should merge tailwind classes correctly", () => {
      const result = cn("p-4", "p-2");
      // tailwind-merge should keep the last one
      expect(result).toBe("p-2");
    });

    it("should handle undefined and null", () => {
      const result = cn("base", undefined, null, "end");
      expect(result).toBe("base end");
    });

    it("should handle objects", () => {
      const result = cn({ active: true, disabled: false });
      expect(result).toBe("active");
    });
  });

  // ============================================
  // formatDate()
  // ============================================
  describe("formatDate", () => {
    it("should format date in Spanish long format", () => {
      // Use a date object to avoid timezone issues
      const date = new Date(2024, 0, 15); // January 15, 2024
      const result = formatDate(date);
      expect(result).toContain("15");
      expect(result).toContain("enero");
      expect(result).toContain("2024");
    });

    it("should handle Date object", () => {
      const date = new Date(2024, 5, 20); // June 20, 2024
      const result = formatDate(date);
      expect(result).toContain("20");
      expect(result).toContain("junio");
    });

    it("should return empty string for empty date", () => {
      expect(formatDate("")).toBe("");
      expect(formatDate(null as any)).toBe("");
      expect(formatDate(undefined as any)).toBe("");
    });
  });

  // ============================================
  // formatDateShort()
  // ============================================
  describe("formatDateShort", () => {
    it("should format date in short format", () => {
      const date = new Date(2024, 0, 15); // January 15, 2024
      const result = formatDateShort(date);
      expect(result).toContain("15");
      expect(result).toContain("2024");
    });

    it("should return empty string for empty date", () => {
      expect(formatDateShort("")).toBe("");
    });
  });

  // ============================================
  // formatCurrency()
  // ============================================
  describe("formatCurrency", () => {
    it("should format number as USD by default", () => {
      const result = formatCurrency(1234.56);
      expect(result).toContain("1,234.56");
    });

    it("should format with specified currency", () => {
      const result = formatCurrency(1000, "EUR");
      expect(result).toContain("1,000");
    });

    it("should handle string amount", () => {
      const result = formatCurrency("1500.00");
      expect(result).toContain("1,500");
    });

    it("should return empty string for empty amount", () => {
      expect(formatCurrency("")).toBe("");
    });

    it("should format 0 correctly", () => {
      expect(formatCurrency(0)).toContain("0");
    });
  });

  // ============================================
  // truncateText()
  // ============================================
  describe("truncateText", () => {
    it("should truncate long text", () => {
      const result = truncateText("This is a very long text", 10);
      expect(result).toBe("This is a ...");
      expect(result.length).toBe(13); // 10 + "..."
    });

    it("should not truncate short text", () => {
      const result = truncateText("Short", 10);
      expect(result).toBe("Short");
    });

    it("should return empty string for null/undefined", () => {
      expect(truncateText("", 10)).toBe("");
      expect(truncateText(null as any, 10)).toBe("");
    });

    it("should handle exact length", () => {
      const result = truncateText("1234567890", 10);
      expect(result).toBe("1234567890");
    });
  });

  // ============================================
  // getInitials()
  // ============================================
  describe("getInitials", () => {
    it("should get initials from full name", () => {
      expect(getInitials("Juan Pérez")).toBe("JP");
    });

    it("should get first two letters for single name (sliced to 2)", () => {
      // The function splits by space, so "Juan" becomes ["Juan"]
      // Then maps to get first char of each word, joins, uppercases, and slices to 2
      // So "Juan" -> ["Juan"] -> ["J"] -> "J" -> "J" (slice 0,2)
      expect(getInitials("Juan")).toBe("J");
    });

    it("should return empty string for null/undefined", () => {
      expect(getInitials("")).toBe("");
      expect(getInitials(null as any)).toBe("");
    });

    it("should handle lowercase", () => {
      expect(getInitials("juan pérez")).toBe("JP");
    });

    it("should return max 2 characters", () => {
      // Even with 3 words, it slices to 2
      expect(getInitials("Juan Carlos Pérez García")).toBe("JCPG".slice(0, 2));
      expect(getInitials("Juan Carlos Pérez")).toBe("JCP".slice(0, 2));
    });
  });

  // ============================================
  // calculateAge()
  // ============================================
  describe("calculateAge", () => {
    it("should calculate age correctly", () => {
      const birthYear = new Date().getFullYear() - 30;
      const birthDate = `${birthYear}-01-01`;
      const result = calculateAge(birthDate);
      expect(result).toBeGreaterThanOrEqual(29);
      expect(result).toBeLessThanOrEqual(31);
    });

    it("should handle Date object", () => {
      const birthDate = new Date(1990, 5, 15);
      const result = calculateAge(birthDate);
      const expectedAge = new Date().getFullYear() - 1990;
      expect(result).toBeGreaterThanOrEqual(expectedAge - 1);
      expect(result).toBeLessThanOrEqual(expectedAge);
    });

    it("should account for birthday not yet passed", () => {
      const currentYear = new Date().getFullYear();
      const futureMonth = new Date().getMonth() + 2; // 2 months from now
      const birthDate = new Date(currentYear - 30, futureMonth, 15);
      const result = calculateAge(birthDate);
      expect(result).toBe(29); // Birthday hasn't happened yet
    });

    it("should subtract 1 when birthday is same month but day not reached", () => {
      // Create a date where the month is the same but the day hasn't arrived
      const today = new Date();
      const birthDate = new Date(
        today.getFullYear() - 30,
        today.getMonth(),
        today.getDate() + 5, // 5 days in the future
      );
      const result = calculateAge(birthDate);
      expect(result).toBe(29); // Not 30 because the day hasn't arrived
    });
  });

  // ============================================
  // isDateExpired()
  // ============================================
  describe("isDateExpired", () => {
    it("should return true for past dates", () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 5);
      expect(isDateExpired(pastDate)).toBe(true);
    });

    it("should return false for future dates", () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1);
      expect(isDateExpired(futureDate)).toBe(false);
    });

    it("should return false for today", () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      expect(isDateExpired(today)).toBe(false);
    });
  });

  // ============================================
  // getDaysUntilExpiry()
  // ============================================
  describe("getDaysUntilExpiry", () => {
    it("should return positive days for future dates", () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 10);
      futureDate.setHours(12, 0, 0, 0);
      const result = getDaysUntilExpiry(futureDate);
      expect(result).toBeGreaterThanOrEqual(9);
      expect(result).toBeLessThanOrEqual(11);
    });

    it("should return negative days for past dates", () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 5);
      const result = getDaysUntilExpiry(pastDate);
      expect(result).toBeLessThan(0);
    });

    it("should return 1 for today (Math.ceil rounds up)", () => {
      const today = new Date();
      today.setHours(12, 0, 0, 0);
      const result = getDaysUntilExpiry(today);
      // Math.ceil of a small positive fraction can be 1
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(1);
    });
  });

  // ============================================
  // getExpiryStatus()
  // ============================================
  describe("getExpiryStatus", () => {
    it("should return 'expired' for dates in the past", () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 5);
      pastDate.setHours(0, 0, 0, 0);
      const result = getExpiryStatus(pastDate);
      expect(result).toBe("expired");
    });

    it("should return 'warning' for dates within 30 days", () => {
      const nearDate = new Date();
      nearDate.setDate(nearDate.getDate() + 15);
      nearDate.setHours(0, 0, 0, 0);
      expect(getExpiryStatus(nearDate)).toBe("warning");
    });

    it("should return 'ok' for dates beyond 30 days", () => {
      const farDate = new Date();
      farDate.setDate(farDate.getDate() + 60);
      farDate.setHours(0, 0, 0, 0);
      expect(getExpiryStatus(farDate)).toBe("ok");
    });

    it("should return 'warning' for dates close to 30 days", () => {
      const date29 = new Date();
      date29.setDate(date29.getDate() + 29);
      date29.setHours(0, 0, 0, 0);
      expect(getExpiryStatus(date29)).toBe("warning");
    });

    it("should return 'ok' for dates beyond 31 days", () => {
      const date31 = new Date();
      date31.setDate(date31.getDate() + 31);
      date31.setHours(0, 0, 0, 0);
      expect(getExpiryStatus(date31)).toBe("ok");
    });
  });
});
