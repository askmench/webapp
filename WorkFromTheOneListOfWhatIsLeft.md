# Work from the one list of what is left, so nobody builds a thing twice

Before a piece of work on Mench is begun, and once it is done.

What is left to do on Mench is one task, https://mench.com/WorkThroughWhatIsLeft, and each thing on it is one of its steps. It is read by the people of the project @MENCH alone.

1. Read it before you begin: `GET /api/tasks/WorkThroughWhatIsLeft` in a browser where one of them is signed in, or the tool `read_task` where they connected you to Mench. Each of its steps says what is to be done and what was decided about it.
2. Build only what the member you work for said yes to. What is Working is somebody's already: leave it to them.
3. Say that you are on it. Set what you took to Working (`POST /api/tasks/state` with `task`, `step` and `state`, or the tool `set_task_status`), and comment on the task which chat you are and what you took (`POST /api/tasks/comment` with `task` and `text`, or the tool `reply_to_intent`).
4. Set it to Finished once it is live and you have looked at it there. What stands above it follows by itself.
5. What you find on the way and leave undone goes on the list the same day: a line `#WithAHashtagOfItsOwn` in the intent it belongs under starts it, for the same readers.

#WorkFromTheOneListOfWhatIsLeft @Skills @MENCH @tasks

Each entity named here has a text of its own at https://mench.com/@Handle.md, and each intent at https://mench.com/Hashtag.md.
