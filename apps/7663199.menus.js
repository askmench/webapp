'use strict';
// The menus of My Data: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('MyDataTabs', 'My Data tabs', 'far fa-right-left',
    'The two ways data moves: into Mench, and out of it.', [['in', 'Bring in'], ['out', 'Take out']], { kind: 'tabs' }),
  M('MyDataFromChatGPT', 'Bring your data from ChatGPT', 'far fa-list-ol',
    'How to ask ChatGPT for your data, step by step.', [
    ['1', 'Sign in to ChatGPT on the web, open your profile menu and choose <b>Settings</b>.', '', { step: 1 }],
    ['2', 'Open <b>Data controls</b>. Beside Export data choose <b>Export</b>, then <b>Confirm export</b>.', '', { step: 2 }],
    ['3', 'ChatGPT sends you an email or a text when the file is ready, in minutes or in days. Choose <b>Download data export</b> in it within 24 hours, signed in to the same account.', '', { step: 3 }],
    ['4', 'Choose that .zip below, as it came.', '', { step: 4 }]], { kind: 'steps' }),
  M('MyDataFromClaude', 'Bring your data from Claude', 'far fa-list-ol',
    'How to ask Claude for your data, step by step.', [
    ['1', 'On claude.ai or in Claude Desktop, not the phone app, open <b>Settings</b> and then <b>Privacy</b>.', '', { step: 1 }],
    ['2', 'Choose <b>Export data</b> and confirm.', '', { step: 2 }],
    ['3', 'Claude emails you a link. Download the .zip within 24 hours, signed in to your account.', '', { step: 3 }],
    ['4', 'Choose that .zip below, as it came.', '', { step: 4 }]], { kind: 'steps' }),
  M('MyDataFromGemini', 'Bring your data from Gemini', 'far fa-list-ol',
    'How to ask Gemini for your data, step by step.', [
    ['1', 'Go to <b>takeout.google.com</b> and choose <b>Deselect all</b>.', '', { step: 1 }],
    ['2', 'Tick <b>My Activity</b>, press <b>All activity data included</b>, choose <b>Deselect all</b> there, tick <b>Gemini Apps</b> and press <b>OK</b>.', '', { step: 2 }],
    ['3', 'Press <b>Multiple formats</b> under My Activity and set its records to <b>JSON</b>. The page of HTML that Takeout writes otherwise is not read here.', '', { step: 3 }],
    ['4', 'Choose <b>Next step</b> and <b>Create export</b>. Google emails you a link to the .zip.', '', { step: 4 }],
    ['5', 'Choose that .zip below, as it came.', '', { step: 5 }]], { kind: 'steps' }),
  M('MyDataFromGrok', 'Bring your data from Grok', 'far fa-list-ol',
    'How to ask Grok for your data, step by step.', [
    ['1', 'Go to <b>accounts.x.ai/data</b> and sign in with the account you use for Grok. On grok.com it is under Settings, Data Controls.', '', { step: 1 }],
    ['2', 'Under Download account data press <b>Download</b>.', '', { step: 2 }],
    ['3', 'When it is ready, download the file: a .zip, or one .json.', '', { step: 3 }], ['4', 'Choose it below, as it came.', '', { step: 4 }]], { kind: 'steps' }),
  M('MyDataFromMetaAI', 'Bring your data from Meta AI', 'far fa-list-ol',
    'How to ask Meta AI for your data, step by step.', [
    ['1', 'In the Meta AI app open the <b>Menu</b>, then <b>Settings</b>, then <b>Data & privacy</b>.', '', { step: 1 }],
    ['2', 'Choose <b>Manage your information</b>, <b>Download your information</b>, <b>Export your information</b> and <b>Create export</b>.', '', { step: 2 }],
    ['3', 'Pick your profile and <b>Export to device</b>, set the format to <b>JSON</b>, and start the export.', '', { step: 3 }],
    ['4', 'Choose the file below. It is kept in your Drive. The conversations in Meta AI\'s file are not read here yet: bring in what it remembers with the prompt further down.', '', { step: 4 }]], { kind: 'steps' }),
  M('MyDataParts', 'What is brought in', 'far fa-square-check',
    'The parts of a file from another service that can be brought in, each ticked by itself.', [
    ['chats', 'The conversations'], ['memory', 'What it remembered about you'], ['instructions', 'What you told it to do'],
    ['docs', 'The documents of your teams'], ['knowledge', 'Let agents draw on those documents'], ['file', 'Keep the file in my Drive']], { kind: 'choices', names: true }),
  M('MyDataShapes', 'Shapes of the file', 'far fa-file-export',
    'The shapes your conversations can be written in.', [
    ['chatgpt', 'As a ChatGPT export (.zip)'], ['claude', 'As a Claude export (.zip)'], ['md', 'As a document to read (.md)']], { kind: 'choices' }),
  M('MyDataTakeTo', 'Where to take it', 'far fa-arrow-up-right-from-square',
    'Where your data can go from here, and how. The first line of each one\'s description says how.', [
    ['gemini', 'Gemini', 'On gemini.google.com open <b>Settings & help</b>, then <b>Import memory to Gemini</b>. Under Import chats press <b>Add</b> and choose the .zip written as a ChatGPT or a Claude export: Gemini takes both, up to five a day. Paste the memory text into the box on that page and press <b>Add memory</b>. Google does not offer this in the EEA, Switzerland or the United Kingdom, nor to work, school or supervised accounts.'],
    ['claude', 'Claude', 'Open <b>Settings</b>, then <b>Your Claude</b> (Memory or Capabilities in an older layout), choose <b>Start import</b> and paste the memory text. Claude has no import of conversations: add the document of them to a team, and it reads them there.'],
    ['chatgpt', 'ChatGPT', 'ChatGPT has no import of its own. Attach the document of your conversations to a chat or a team, and paste the memory text into a chat with the words <b>remember this about me</b>.'],
    ['others', 'Grok and others', 'Attach the document of your conversations to a chat, and paste the memory text into it.']], { kind: 'choices', tips: true }),
];
