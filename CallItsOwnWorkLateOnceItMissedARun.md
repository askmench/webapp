# Call the work Mench does by itself late once it missed a run

One run may wait until another is done. Once more than two of its paces went by since its last run, something is wrong: a test of Mench Tests fails, and a task is made of it.

- @PacesSinceItsLastRun > 2

#CallItsOwnWorkLateOnceItMissedARun @IsLate @AttentionRules @BackgroundJobs
