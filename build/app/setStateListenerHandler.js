"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SetStateListenerHandler = void 0;
const string_1 = require("../lib/string.js");
const utils_1 = require("../lib/utils.js");
const exchangeValue_1 = require("../lib/exchangeValue.js");
const telegram_1 = require("./telegram.js");
class SetStateListenerHandler {
    appContext;
    constructor(appContext) {
        this.appContext = appContext;
    }
    async handleSetStateListener(state, setStateIdsToListenTo, id) {
        const index = setStateIdsToListenTo.findIndex(el => el.id == id);
        const setStateId = index >= 0 ? setStateIdsToListenTo[index] : undefined;
        if (state && setStateId) {
            this.appContext.adapter.log.debug(`Subscribed state changed: { id : ${id} , state : ${(0, string_1.jsonString)(state)} }`);
            const { userToSend, confirm, returnText, parse_mode } = setStateId;
            this.appContext.adapter.log.debug(`Matched listener entry: ${(0, string_1.jsonString)(setStateId)}`);
            if (await this.handlePreConfirm(confirm, state, returnText, setStateId, userToSend, parse_mode)) {
                return;
            }
            await this.handlePostConfirm(confirm, state, returnText, setStateId, userToSend, parse_mode, setStateIdsToListenTo, index);
        }
    }
    async handlePreConfirm(confirm, state, returnText, el, userToSend, parse_mode) {
        if ((0, utils_1.isTruthy)(confirm) && !state?.ack && returnText?.includes('{confirmSet:')) {
            const { substring } = (0, string_1.decomposeText)(returnText, '{confirmSet:', '}');
            const splitSubstring = substring.split(':');
            let text = '';
            if ((0, utils_1.isDefined)(state.val)) {
                text = splitSubstring[2]?.includes('noValue')
                    ? splitSubstring[1]
                    : (0, exchangeValue_1.exchangePlaceholderWithValue)(splitSubstring[1], state.val.toString());
            }
            this.appContext.adapter.log.debug(`Return-text: ${text}`);
            if (text === '') {
                this.appContext.adapter.log.error('The return text cannot be empty, please check.');
            }
            await (0, telegram_1.sendToTelegram)({
                instance: el.instance,
                textToSend: text,
                parse_mode: parse_mode,
                userToSend,
                appContext: this.appContext,
            });
            return true;
        }
        return false;
    }
    async handlePostConfirm(confirm, state, returnText, el, userToSend, parse_mode, setStateIdsToListenTo, key) {
        if (!(0, utils_1.isFalsy)(confirm) && state?.ack) {
            let textToSend = returnText;
            if (textToSend?.includes('{confirmSet:')) {
                textToSend = (0, string_1.decomposeText)(textToSend, '{confirmSet:', '}').textExcludeSubstring;
            }
            if (textToSend?.includes('{setDynamicValue')) {
                const { textExcludeSubstring, substringExcludeSearch } = (0, string_1.decomposeText)(textToSend, '{setDynamicValue:', '}');
                const splitSubstring = substringExcludeSearch.split(':');
                const confirmText = splitSubstring[2];
                textToSend = `${textExcludeSubstring} ${confirmText}`;
            }
            const { textToSend: changedText, error } = (0, exchangeValue_1.exchangeValue)(this.appContext, textToSend ?? '', state.val?.toString());
            if (!error) {
                textToSend = changedText;
            }
            this.appContext.adapter.log.debug(`Value to send: ${textToSend}`);
            await (0, telegram_1.sendToTelegram)({
                instance: el.instance,
                userToSend,
                textToSend,
                parse_mode,
                appContext: this.appContext,
            });
            setStateIdsToListenTo.splice(key, 1);
        }
    }
}
exports.SetStateListenerHandler = SetStateListenerHandler;
//# sourceMappingURL=setStateListenerHandler.js.map