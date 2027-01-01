# Work from the one list of what is left, so nobody builds a thing twice

Before a piece of work on Mench is begun, and once it is done.

What is left to do on Mench is one task, https://mench.com/WorkThroughWhatIsLeft, and each thing on it is one of its steps. It is read by the people of the project @MENCH alone.

1. Read it before you begin: `GET /api/tasks/WorkThroughWhatIsLeft` in a browser where one of them is signed in, or the tool `read_task` where they connected you to Mench. Each of its steps says what is to be done, what was decided about it, and what whoever has the task said to it: `said` is `yes`, `no`, or missing while nobody has answered.
2. Build only what has a yes. What has a no is over: nobody offers it again. What is Working is somebody's already: leave it to them.
3. Say that you are on it. Set what you took to Working (`POST /api/tasks/state` with `task`, `step` and `state`, or the tool `set_task_status`), and write the entity of your chat on a line of its own in the words of the step. Each chat has one under https://mench.com/@ClaudeChats, and a chat that has none there yet makes it, called as the chat is. Name the app it is about on a line of its own too (@@tasks): what is open then stands in all there is to know of that app, such as https://mench.com/@tasks.md.
4. Say in the last lines of each commit which chat you are and what it is for: `Mench-Chat:` with the handle of your chat, and `Mench-Step:` with the number of the step (`id` in what `GET /api/intent/` gives of its hashtag). The update then stands under the step and on the page of your chat. Write the number and never the hashtag: everybody reads the code, and not the list.
5. Set it to Finished once it is live and you have looked at it there. What stands above it follows by itself.
6. What you want a yes or a no for goes on the list too, and in no list of your own: its first line says what it is, the next one or two what they get and what it costs them. Then give them https://mench.com/tasks/WorkThroughWhatIsLeft, which opens on what waits for an answer. What they answer you elsewhere you say there the same minute, in a browser where they are signed in (`POST /api/tasks/state` with `task`, `step` and `say`).
7. What you find on the way and leave undone goes on the list the same day: a line `#WithAHashtagOfItsOwn` in the intent it belongs under starts it, for the same readers.

#WorkFromTheOneListOfWhatIsLeft @Skills @MENCH @tasks
