  /* ---------- views ---------- */
  let ready = null;                                         // what a view wants done once its HTML is on the page
  // First steps: the words of each step, and its ticks redrawn in place after a press so the lists under them never jump
  function firstSay(d) {
    const all = [d.people >= 3, d.tags >= 1, d.ai >= 1, !!d.photo, d.posts >= 1], left = all.filter(x => !x).length;
    return { all, left, say: left ? Tx('SayWelcomeToGoInAnyOrder9c1y', "Welcome, {}. {} to go, in any order.", (ME.name || ME.handle), '' + left + (left === 1 ? ' step' : ' steps')) : Tx('SayAllDoneYourFeedIsReady88la', "All done. Your feed is ready."),
      steps: [[Tx('SayFollowThreePeople', "Follow three people"), Tx('SayFollowedSoFarTheirPostsComeIntoYourFollowing9yd9', "{} followed so far. Their posts come into your Following.", d.people)],
        [Tx('SayFollowAHashtag', "Follow a hashtag"), Tx('SayAHashtagIsOnePostFollowItAndEveryPostThatRef8p0m', "A #hashtag is one post. Follow it and every post that references it comes into your Following.")],
        [Tx('SayConnectAnAIApp7t6t', "Connect an AI app"), d.ai ? Tx('SayConnectedItAnswersThePostsWhereYouReferenceI197m', "Connected. It answers the posts where you reference it, in public, on your key.") : Tx('SayFollowOneAndAddYourOwnKeyItThenAnswersThePos6d5i', "Follow one and add your own key. It then answers the posts where you reference it, in public, on your key.")],
        [Tx('SayAddYourPhoto', "Add your photo"), Tx('SayARealPhotoGetsYouFollowedFarMoreOftenThanAnI17ed', "A real photo gets you followed far more often than an icon.")],
        [Tx('SayWriteYourFirstPost', "Write your first post"), Tx('SaySayWhoYouAreOrWhatYouAreWorkingOnReferenceHa0nrd', "Say who you are or what you are working on. Reference @handles and #hashtags as you write.")]] };
  }
  async function firstTick() {
    if (route()[0] !== 'firststeps' || !document.querySelector('.fsteps')) return;
    const r = await get('/api/firststeps').catch(() => null); if (!r || !document.querySelector('.fsteps')) return;
    const s = firstSay(r.done);
    document.querySelectorAll('.fstep[data-fstep]').forEach(sec => { const i = +sec.dataset.fstep; sec.classList.toggle('ok', s.all[i]); const m = sec.querySelector('h2 > :first-child'); if (m) m.outerHTML = checkMark(s.all[i]); const l = sec.querySelector('.fline'); if (l) l.textContent = s.steps[i][1]; });
    const say = document.querySelector('.fsay'); if (say) say.textContent = s.say;
    const end = document.querySelector('.fend a'); if (end) { end.classList.toggle('line', !!s.left); end.textContent = s.left ? Tx('SaySkipToTheFeed', "Skip to the feed") : Tx('SayOpenTheFeed', "Open the feed"); }
  }
