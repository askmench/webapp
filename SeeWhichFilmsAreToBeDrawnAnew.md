# See which films are to be drawn anew

Some films are drawn by the code of Mench: each stands under @DrawnFilms. Such a film shows words of the intent that shows it, a date or a name. Once an hour the server looks whether an intent that shows one of them was changed after the film was drawn, and makes a task of that film for whoever sent it: to see whether the film still says what the intent says, and to draw it anew where it does not. The task is finished by itself once the film is as new as what it shows again.

- @Loops 3600

#SeeWhichFilmsAreToBeDrawnAnew @JobDrawnFilms @tasks
