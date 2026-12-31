# Run every loop when its time comes

The server looks whether a loop's minute has come, and runs each loop that is owed a run, once. A run that was missed while no server was running, or cut off by a restart, is run again.

- @Loops 20

#RunEveryLoopInTime @JobLoops @BackgroundView
