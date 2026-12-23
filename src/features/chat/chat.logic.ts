const MAX_TITLE = 41;
type ChatStatus = 
    "ready" | "submitted" | "streaming" | "error" 
type ChatPhase = 
    | {kind: "idle"}
    | {kind: "thinking"}
    | {kind: "streaming"}
    | {kind: "failed"; message: string};

export function deriveTitle(s: string): string{

    const clean= s.replace(/\s+/g, " ").trim();

    if(!clean) return "New chat";
    if(clean.length <= MAX_TITLE) return clean;

    const limit = MAX_TITLE - 1; // end of sentence is ...
    const lastSpace = clean.slice(0, limit + 1).lastIndexOf(" ");
    const cut = clean.slice(0, lastSpace > 0 ? lastSpace : limit);


    return `${cut}…`;
    
}

export function toPhase(status: ChatStatus, error?: Error): ChatPhase{
    switch(status){
        case "ready": return {kind: "idle"};
        case "submitted": return {kind: "thinking"};
        case "streaming":return {kind: "streaming"};
        case "error": return {kind: "failed", message: readErrorMessage(error)}
        default:
            return status satisfies never;
    }
}

function readErrorMessage(error?: Error): string{
    if(!error?.message) return "Something went wrong";
    try {
        const data: unknown = JSON.parse(error.message);
        console.log("apa ini ", data);
        if (typeof data === 'object' && data != null && "error" in data && typeof data.error === 'string'){
            return data.error;
        }
    }catch {
       
    }
    return error.message;
}