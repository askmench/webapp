# Call a guest pending until they are answered, for as long as an answer still helps them

A question from months ago needs no answer any more. After as many days as this rule says its conversation counts as done, until the guest writes again.

- @NotAnsweredYet >= 1
- @DaysNotAnswered <= 30

#CallAGuestPendingUntilTheyAreAnswered @MessagesPending @AttentionRules @Conversations
