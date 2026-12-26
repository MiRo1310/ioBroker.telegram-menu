"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.idBySelector = void 0;
const config_1 = require("../config/config.js");
const exchangeValue_1 = require("../lib/exchangeValue.js");
const string_1 = require("../lib/string.js");
const telegram_1 = require("./telegram.js");
const idBySelector = async ({ instance, selector, text, userToSend, newline, appContext, }) => {
    let text2Send = '';
    const functions = selector.replace(config_1.config.functionSelektor, '');
    let enums = [];
    const result = await appContext.adapter.getEnumsAsync();
    const enumsFunctions = result?.['enum.functions'][`enum.functions.${functions}`];
    if (!enumsFunctions) {
        return;
    }
    enums = enumsFunctions.common.members;
    if (!enums) {
        return;
    }
    const promises = enums.map(async (id) => {
        const value = await appContext.adapter.getForeignStateAsync(id);
        let newText = text;
        if (text.includes('{common.name}')) {
            const result = await appContext.adapter.getForeignObjectAsync(id);
            newText = newText.replace('{common.name}', getCommonName({ name: result?.common.name, appContext }));
        }
        if (text.includes('{folder.name}')) {
            const result = await appContext.adapter.getForeignObjectAsync(removeLastPartOfId(id));
            newText = newText.replace('{folder.name}', getCommonName({ name: result?.common.name, appContext }));
        }
        const { textToSend } = (0, exchangeValue_1.exchangeValue)(appContext, newText, value?.val ?? '');
        text2Send += textToSend;
        text2Send += (0, string_1.ifTruthyAddNewLine)(newline);
    });
    await Promise.all(promises);
    await (0, telegram_1.sendToTelegram)({
        instance,
        userToSend,
        textToSend: text2Send,
        appContext,
    });
};
exports.idBySelector = idBySelector;
function getCommonName({ name, appContext }) {
    const language = appContext.adapter.language ?? 'en';
    if (!name) {
        return '';
    }
    if (typeof name === 'string') {
        return name;
    }
    // istanbul ignore else — language ist durch `?? 'en'` nie falsy, der else-Pfad ist strukturell unerreichbar
    if (language) {
        return name[language] ?? '';
    }
    /* istanbul ignore next */
    return '';
}
function removeLastPartOfId(id) {
    const parts = id.split('.');
    parts.pop();
    return parts.join('.');
}
//# sourceMappingURL=idBySelector.js.map