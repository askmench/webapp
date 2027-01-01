# Do tasks by these rules

Each is an intent that references @TaskRules. They hold for every task, and whoever runs a project can say them otherwise there.

- Open the three dots of a project in Tasks and choose Task Rules. Each has a switch there, and its number beside it. What you change holds for that project and the ones under it, and is an intent of its own.
- A line that names one of the entities under @TaskMeasures with a number says when a rule holds. It holds where all of these lines do.
- A line that names one of the entities under @TaskRulesSay says what follows. With a 0 behind it, that it does not.
- Change one of these here, and it changes for every project that did not say it itself.

#DoTasksByTheseRules

## Finish a task only once its steps are done

Whoever presses Finished sooner is told how many are still open. A step that is Cancelled is out of the way, and whoever may finish tasks early does.

- @StepsStillOpen >= 1

#FinishATaskAfterItsSteps @CannotBeFinished @TaskRules @tasks

## Start the clock with the first step somebody checks

Whoever has the task need not press Working first. Where their clock runs on another task it goes on there, and where nothing is left to do after that step it does not start.

- @StepsCheckedOff >= 1
- @StepsStillOpen >= 1

#StartAClockWithTheFirstStep @StartsItsClock @TaskRules @tasks

## Count a clock that was left running only up to the last thing done

Somebody goes home and forgets to press Finished. Once their clock stops, or they come back to the task, their time ends with the last step they checked or the last thing they wrote there.

- @HoursWithNothingDone > 10

#StopAClockThatWasLeftRunning @StopsItsClock @TaskRules @tasks

## Keep a new task to the people it is for

To its project, or where it is in none to whoever wrote it and whoever it names. The lock in its window opens it for everyone.

#KeepANewTaskToItsPeople @KeptToItsPeople @TaskRules @tasks

## Tell a project a day before that nobody took a task

Everybody in it is told by the agent of their site, with a button to take the task. What falls into the night waits for the morning.

- @HoursUntilItStarts <= 24

#TellADayBeforeThatNobodyTookIt @TellsItsPeople @TaskRules @tasks

## Tell them again three hours before

Where still nobody took the task.

- @HoursUntilItStarts <= 3

#TellItAgainThreeHoursBefore @TellsItsPeople @TaskRules @tasks
