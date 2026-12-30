# Rexma

An agentic WebGIS builder: a chat assistant that builds interactive **Maps** and PDF reports of **Analyses**, for business, research or exploration.

## Language

### Chats

**User**:
A person who signs in and works with the assistant, for their own business, research or curiosity.
_Avoid_: Client, customer, account

**Chat**:
One conversation between a **User** and the assistant. It owns at most one **Map**. A Chat with no **Message** yet is untitled.
_Avoid_: Conversation, thread

**Project**:
A group of one **User**'s **Chats** about the same subject. Planned, not built yet.
_Avoid_: Folder, workspace

**Message**:
What a **User** types into a **Chat**. Answers to an **Approval** are not Messages.
_Avoid_: Prompt, request

**Daily Limit**:
The number of **Messages** one **User** may send per day. It is higher with a **Subscription**.
_Avoid_: Quota, credits

### Pages

**Page**:
One saved HTML document that the assistant built for its **User**. It never changes: asking for a change makes a new Page. It belongs to that User, not to the **Chat** it was made in.
_Avoid_: Site, website, page version

**Publishing**:
Making a **Page** public at its own link. **Unpublishing** takes it back.
_Avoid_: Sharing, deploying

**Approval**:
A **User**'s yes or no to one request by the assistant to publish a **Page**.
_Avoid_: Confirmation, consent

### Maps

**Map**:
The interactive map of one **Chat**, built by the assistant one **Map Update** at a time. "WebGIS" describes the product; the thing built is a Map.
_Avoid_: WebGIS (for the thing), web map

**Step**:
The smallest change to a **Map**: setting the heading, the basemap, the view or the legend, or adding a source, a layer or a popup.
_Avoid_: Change, edit, operation

**Map Update**:
One request by the assistant to change a **Map**, with one to five **Steps**. It is saved whole or not at all.
_Avoid_: Change, edit, patch

**Map Version**:
A saved state of a **Map**. Each accepted **Map Update** makes exactly one; a rejected one makes none.
_Avoid_: Revision, snapshot

**Current Version**:
The **Map Version** that the **User** sees and that the next **Map Update** builds on.

**Undo**:
Making the **Current Version** the one it was built on. Nothing is deleted, there is no redo, and a version left behind by a later **Map Update** cannot be reached again.

### Analysis

**Analysis**:
One spatial question that the assistant answers with spatial operations on **Datasets**. It belongs to one **Chat**.
_Avoid_: Query, processing

**Finding**:
One result of an **Analysis** that a person can check: a number, an area or a statement. It always names the **Datasets** it is based on; a result that cannot is not a Finding.
_Avoid_: Insight, output

**Dataset**:
A set of real geographic facts that the assistant did not write itself. Never invented by a model.
_Avoid_: Data, layer

**Internal Dataset**:
A **Dataset** that is not public: a **User Dataset** or a **Rexma Dataset**.
_Avoid_: Private data, own data

**User Dataset**:
An **Internal Dataset** that a **User** uploads to support their own decisions. Only that User can use it.
_Avoid_: Upload, client data

**Rexma Dataset**:
An **Internal Dataset** that Rexma provides: facts from its own surveyors, or public facts that Rexma has cleaned up. Only **Users** with a **Subscription** can use it.
_Avoid_: Premium data, company data

**External Dataset**:
A **Dataset** of public facts used as they come, such as raw government statistics or OpenStreetMap. Any **User** can use it.
_Avoid_: Open data, public data

**Sketch**:
Geographic shapes or points that the model wrote itself, such as a guessed outline. It may appear on a **Map**, always labelled as a Sketch, but no **Finding** is ever based on it.
_Avoid_: Estimate, approximate data

### Access

**Subscription**:
A **User**'s monthly payment, which raises their **Daily Limit** and unlocks **Rexma Datasets**. Without one, a User can still use the assistant.
_Avoid_: Plan, membership

### Reports

**Report**:
A PDF that presents the **Findings** of one or more **Analyses** from one **Chat**, with their **Maps** and **Datasets**. It never contains a **Sketch**. It never changes: asking for a change makes a new Report.
_Avoid_: Export, document, summary

**Report Purpose**:
What a **Report** is for: business, research or exploration. It decides how the Report is structured.
_Avoid_: Report type, template
