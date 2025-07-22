"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var dotenv_1 = require("dotenv");
var puppeteer_1 = require("puppeteer");
var node_cron_1 = require("node-cron");
var fs_1 = require("fs");
var twilio_1 = require("twilio");
dotenv_1.default.config();
var TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
var TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
var TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM; // e.g. 'whatsapp:+14155238886'
var WHATSAPP_TO = process.env.WHATSAPP_TO; // e.g. 'whatsapp:+9715XXXXXXXX'
var VFS_URL = 'https://visa.vfsglobal.com/are/en/fra/book-an-appointment'; // France VFS UAE page
var twilioClient = new twilio_1.Twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
function sendWhatsAppText(body) {
    return __awaiter(this, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!TWILIO_WHATSAPP_FROM || !WHATSAPP_TO)
                        return [2 /*return*/];
                    return [4 /*yield*/, twilioClient.messages.create({
                            from: TWILIO_WHATSAPP_FROM,
                            to: WHATSAPP_TO,
                            body: body,
                        })];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
function sendWhatsAppImage(imagePath, caption) {
    return __awaiter(this, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!TWILIO_WHATSAPP_FROM || !WHATSAPP_TO)
                        return [2 /*return*/];
                    return [4 /*yield*/, twilioClient.messages.create({
                            from: TWILIO_WHATSAPP_FROM,
                            to: WHATSAPP_TO,
                            body: caption,
                            mediaUrl: [
                            // You need to upload the image to a public URL for WhatsApp. For MVP, we can skip image or use a placeholder.
                            // For now, just send text alert and mention screenshot is saved locally.
                            ],
                        })];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
function checkSlots() {
    return __awaiter(this, void 0, void 0, function () {
        var browser, page, pageContent, slotAvailable, screenshotPath, err_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 9, 11, 14]);
                    return [4 /*yield*/, puppeteer_1.default.launch({ headless: true })];
                case 1:
                    browser = _a.sent();
                    return [4 /*yield*/, browser.newPage()];
                case 2:
                    page = _a.sent();
                    return [4 /*yield*/, page.goto(VFS_URL, { waitUntil: 'networkidle2', timeout: 60000 })];
                case 3:
                    _a.sent();
                    // Wait for main content
                    return [4 /*yield*/, new Promise(function (res) { return setTimeout(res, 5000); })];
                case 4:
                    // Wait for main content
                    _a.sent();
                    return [4 /*yield*/, page.content()];
                case 5:
                    pageContent = _a.sent();
                    slotAvailable = pageContent.includes('Next appointment available') || pageContent.includes('No appointment slots available') === false;
                    if (!slotAvailable) return [3 /*break*/, 8];
                    screenshotPath = "slot_found_".concat(Date.now(), ".png");
                    return [4 /*yield*/, page.screenshot({ path: screenshotPath })];
                case 6:
                    _a.sent();
                    return [4 /*yield*/, sendWhatsAppText('🎉 Slot found for France VFS UAE! Screenshot saved locally.')];
                case 7:
                    _a.sent();
                    // To send image, you need to upload it to a public URL and use sendWhatsAppImage(screenshotUrl, ...)
                    fs_1.default.unlinkSync(screenshotPath);
                    _a.label = 8;
                case 8: return [2 /*return*/, slotAvailable];
                case 9:
                    err_1 = _a.sent();
                    return [4 /*yield*/, sendWhatsAppText("\u26A0\uFE0F Error: ".concat(err_1.message))];
                case 10:
                    _a.sent();
                    return [2 /*return*/, false];
                case 11:
                    if (!browser) return [3 /*break*/, 13];
                    return [4 /*yield*/, browser.close()];
                case 12:
                    _a.sent();
                    _a.label = 13;
                case 13: return [7 /*endfinally*/];
                case 14: return [2 /*return*/];
            }
        });
    });
}
// Schedule: every 12 minutes (between 10–15 min)
node_cron_1.default.schedule('*/12 * * * *', function () { return __awaiter(void 0, void 0, void 0, function () {
    var found, now;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, checkSlots()];
            case 1:
                found = _a.sent();
                if (!!found) return [3 /*break*/, 3];
                now = new Date();
                return [4 /*yield*/, sendWhatsAppText("Checked France \u2013 no slots \u2013 ".concat(now.toLocaleString()))];
            case 2:
                _a.sent();
                _a.label = 3;
            case 3: return [2 /*return*/];
        }
    });
}); });
// Daily heartbeat at 9:00 AM
node_cron_1.default.schedule('0 9 * * *', function () { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, sendWhatsAppText('🤖 Daily heartbeat: France VFS UAE slot checker is running.')];
            case 1:
                _a.sent();
                return [2 /*return*/];
        }
    });
}); });
console.log('ViaJourney Bot started');
