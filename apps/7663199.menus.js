// App 7663199 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  MyDataTabs: { in: 'MyDataTabsBringIn', out: 'MyDataTabsTakeOut' },
  MyDataFromChatGPT: { '1': 'MyDataFromChatGPTStep1', '2': 'MyDataFromChatGPTStep2', '3': 'MyDataFromChatGPTStep3', '4': 'MyDataFromChatGPTStep4' },
  MyDataFromClaude: { '1': 'MyDataFromClaudeStep1', '2': 'MyDataFromClaudeStep2', '3': 'MyDataFromClaudeStep3', '4': 'MyDataFromClaudeStep4' },
  MyDataFromGemini: { '1': 'MyDataFromGeminiStep1', '2': 'MyDataFromGeminiStep2', '3': 'MyDataFromGeminiStep3', '4': 'MyDataFromGeminiStep4', '5': 'MyDataFromGeminiStep5' },
  MyDataFromGrok: { '1': 'MyDataFromGrokStep1', '2': 'MyDataFromGrokStep2', '3': 'MyDataFromGrokStep3', '4': 'MyDataFromGrokStep4' },
  MyDataFromMetaAI: { '1': 'MyDataFromMetaAIStep1', '2': 'MyDataFromMetaAIStep2', '3': 'MyDataFromMetaAIStep3', '4': 'MyDataFromMetaAIStep4' },
  MyDataParts: { _: 'names', chats: 'MyDataPartsTheConversations', memory: 'MyDataPartsWhatItRememberedAboutYou', instructions: 'MyDataPartsWhatYouToldItToDo',
    docs: 'MyDataPartsTheDocumentsOfYourTeams', knowledge: 'MyDataPartsLetAgentsDrawOnThoseDocuments', file: 'MyDataPartsKeepTheFileInMyDrive' },
  MyDataShapes: { chatgpt: 'MyDataShapesAsAChatGPTExportZip', claude: 'MyDataShapesAsAClaudeExportZip', md: 'MyDataShapesAsADocumentToReadMd' },
  MyDataTakeTo: { _: 'tips', gemini: 'MyDataTakeToGemini', claude: 'MyDataTakeToClaude', chatgpt: 'MyDataTakeToChatGPT', others: 'MyDataTakeToGrokAndOthers' },
};
