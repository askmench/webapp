// What the forms of app 3897375 on mench.com, Tasks, sends (apps/6016312.trees.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  Tasks: { to: 'tasks', with: { private: true }, fields: { title: '#WhatIsToBeDone', details: '#MoreAboutTheTask', space: 'Workspaces', people: 'Members', due: 'DueDate' } },
  TimeTracking: { app: 'Tasks', to: 'tasks/time', moments: true, fields: { task: 'Tasks', start: 'TimeStarted', end: 'TimeEnded' } },
};
