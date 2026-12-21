import assert from "node:assert/strict";
import test from "node:test";
import {
  formatIranianMobile,
  formatPriceInput,
  normalizeNumericInput,
} from "../src/utils/numberFormatting.mjs";
import { containsPersianText } from "../src/utils/textFormatting.mjs";

test("formats prices with digit groups while typing", () => {
  assert.equal(formatPriceInput("123456789"), "123,456,789");
  assert.equal(formatPriceInput("۱۲۳۴۵۶۷۸۹"), "123,456,789");
  assert.equal(formatPriceInput("۱۲۳,۴۵"), "12,345");
});

test("keeps phone input numeric and normalizes Persian digits", () => {
  assert.equal(normalizeNumericInput("۰۹۱۲-۳۴۵ ۶۷۸۹"), "09123456789");
});

test("formats Iranian mobile numbers in local and international notation", () => {
  assert.equal(formatIranianMobile("09333333333"), "0933 333 3333");
  assert.equal(formatIranianMobile("+98 9333333333"), "+98 933 333 3333");
  assert.equal(formatIranianMobile("۰۰۹۸۹۳۳۳۳۳۳۳۳۳"), "+98 933 333 3333");
  assert.equal(formatIranianMobile("09333333333", "fa"), "۰۹۳۳ ۳۳۳ ۳۳۳۳");
});

test("detects Persian names independently of interface language", () => {
  assert.equal(containsPersianText("مشاور املاک"), true);
  assert.equal(containsPersianText("Real Estate"), false);
});
