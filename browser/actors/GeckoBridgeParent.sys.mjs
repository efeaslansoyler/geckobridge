// why: The actor module cannot reach autoconfig state; rederive attribution in the trusted parent.
export class GeckoBridgeParent extends JSWindowActorParent {
  receiveMessage({ name, data }) {
    const context = this.browsingContext;
    if (name === "record_step") {
      const message = {
        browserId: context.browserId,
        frameId: context.id,
        isTop: context === context.top,
        pageUrl: context.top.currentWindowGlobal?.documentURI?.spec ?? "",
        step: data,
      };
      Services.obs.notifyObservers(null, "geckobridge-record-step", JSON.stringify(message));
    } else if (name === "pick_update") {
      const message = {
        browserId: context.browserId,
        isTop: context === context.top,
        ...data,
      };
      Services.obs.notifyObservers(null, "geckobridge-pick-update", JSON.stringify(message));
    }
  }
}
