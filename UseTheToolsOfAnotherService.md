# Let an AI model use the tools of another service

Many apps in Connectors have a server of their own for AI models: choose one and sign in there. Any other server that speaks the Model Context Protocol is connected by its address. Where it asks who you are, you are taken there to sign in, or you give it a token. Its tools are brought in, and an AI model you name beside the connection can use them.

- A tool that only reads is used at once. One that changes something is proposed to you first, and done once you say yes.
- Name one tool in your intent, and the model is offered that one alone.
- What a tool answers is information to the model, and never an instruction.
- Mench is such a server too, so an AI model outside can use it the same way.

#UseTheToolsOfAnotherService @MCPServer
