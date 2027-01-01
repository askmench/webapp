# Put the code live that passed every test, and take back what fails

What a loop with @GoesLiveOnceTested changes in the code waits while GitHub runs every test on each change. Those that pass are merged, and the site runs them within a quarter of an hour. When the tests of the live code fail after that and did not before, all of it is taken back. The loop says what went live, what did not and what was taken back. Pause it, and nothing more goes live.

- @Loops 120

#PutLiveWhatPassedEveryTest @JobCodeOnItsWay @Render @GitHub @SiteUpdates
