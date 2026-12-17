export function bridgeUpdate(ctx, reload) {
  let timer = null;
  let requests = 0;

  function busy() {
    return (
      requests ||
      ctx.calls.size ||
      ctx.tabRequests.size ||
      ctx.heldInputFrames.size ||
      ctx.picks.current ||
      ctx.demonstrations.running.size ||
      ctx.recordings.busy ||
      ctx.video.busy ||
      ctx.watches.list.size ||
      ctx.har.roots.size ||
      ctx.networkControl.busy ||
      ctx.browserSettings.entries.size ||
      ctx.extensionPanels.entries.size
    );
  }

  function schedule() {
    if (timer !== null || ctx.shuttingDown) return;
    timer = ctx.setTimeout(() => {
      timer = null;
      if (ctx.shuttingDown) return;
      if (busy()) schedule();
      else reload();
    }, 5000);
  }

  function cancel() {
    ctx.clearTimeout(timer);
    timer = null;
  }

  return {
    schedule,
    cancel,
    get pending() {
      return timer !== null;
    },
    async handle(...args) {
      requests++;
      try {
        await ctx.handle(...args);
      } finally {
        requests--;
        if (timer !== null) {
          cancel();
          schedule();
        }
      }
    },
  };
}
