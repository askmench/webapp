// App 6016312 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  FormAnswers: { _: 'names', single: 'FormAnswersOneChoice', multi: 'FormAnswersSeveralChoices', text: 'FormAnswersWords', number: 'FormAnswersANumber',
    date: 'FormAnswersADate', url: 'FormAnswersALink', file: 'FormAnswersFilesToSend' },
  FormFields: { _: 'names', text: 'FormFieldsYourAnswer', number: 'FormFieldsANumber', date: 'FormFieldsADate', url: 'FormFieldsAWebAddress' },
  FormStillMissing: { _: 'names', single: 'FormStillMissingAChoice', multi: 'FormStillMissingAChoiceMulti', file: 'FormStillMissingAPhotoOrAVideo',
    sign: 'FormStillMissingYourSignature', text: 'FormStillMissingYourAnswerInWords', date: 'FormStillMissingADate', number: 'FormStillMissingANumber',
    url: 'FormStillMissingAWebAddress' },
  SignModes: { type: 'SignModesWriteIt', draw: 'SignModesDrawIt' },
  YesOrNo: { _: 'names', yes: 'YesOrNoYes', no: 'YesOrNoNo' },
};
