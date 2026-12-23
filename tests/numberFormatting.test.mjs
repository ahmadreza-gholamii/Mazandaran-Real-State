import assert from "node:assert/strict";
import test from "node:test";
import {
  formatAreaInput,
  formatAreaInWords,
  formatIranianMobile,
  formatPriceInput,
  formatPriceInWords,
  normalizeNumericInput,
} from "../src/utils/numberFormatting.mjs";
import { containsPersianText } from "../src/utils/textFormatting.mjs";

test("formats prices with digit groups while typing", () => {
  assert.equal(formatPriceInput("123456789"), "123,456,789");
  assert.equal(formatPriceInput("۱۲۳۴۵۶۷۸۹"), "123,456,789");
  assert.equal(formatPriceInput("۱۲۳,۴۵"), "12,345");
});

test("limits formatted prices to 18 digits", () => {
  assert.equal(formatPriceInput("123456789012345678"), "123,456,789,012,345,678");
  assert.equal(formatPriceInput("1234567890123456789"), "123,456,789,012,345,678");
  assert.equal(
    formatPriceInput("۱۲۳۴۵۶۷۸۹۰۱۲۳۴۵۶۷۸۹"),
    "123,456,789,012,345,678",
  );
});

test("formats area input with digit grouping and a ten-digit limit", () => {
  assert.equal(formatAreaInput("250000"), "250,000");
  assert.equal(formatAreaInput("۲۵۰۰۰۰.۵۰"), "250,000.50");
  assert.equal(formatAreaInput("12345678901"), "1,234,567,890");
  assert.equal(formatAreaInput("123456789.12"), "123,456,789.1");
  assert.equal(formatAreaInput("1234567890."), "1,234,567,890");
});

test("formats area as readable square-meter units", () => {
  assert.equal(formatAreaInWords("250000"), "۲۵۰ هزار متر مربع");
  assert.equal(
    formatAreaInWords("250000.5"),
    "۲۵۰ هزار و ۰٫۵ متر مربع",
  );
  assert.equal(formatAreaInWords("250000", "en"), "250 thousand square meters");
  assert.equal(formatAreaInWords(""), "");
});

test("formats prices as readable Toman amounts", () => {
  assert.equal(formatPriceInWords("25"), "۲۵ تومان");
  assert.equal(formatPriceInWords("۲۶۰۰۰۰"), "۲۶۰ هزار تومان");
  assert.equal(
    formatPriceInWords("197500000"),
    "۱۹۷ میلیون و ۵۰۰ هزار تومان",
  );
  assert.equal(
    formatPriceInWords("197500000", "en"),
    "197 million and 500 thousand Toman",
  );
  assert.equal(formatPriceInWords(""), "");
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
