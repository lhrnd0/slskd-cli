# Test CLI commands against a private Soulseek server

HTTP fixtures could pass while slskd was disconnected from Soulseek.
Workflow and functional tests use the built CLI and a real slskd instance for server operations.
A second slskd account shares a file through a private Soulfind network, giving tests a repeatable search and transfer workflow.

This setup follows the [soulseek-rs end-to-end tests](https://github.com/michel/soulseek-rs#end-to-end-tests) and uses the [Soulfind container](https://github.com/soulfind-dev/soulfind#container-image).

Automated tests select private mode. Local development can select public Soulseek explicitly.
