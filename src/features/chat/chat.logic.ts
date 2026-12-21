export function deriveTitle(s: string): string{

    const clean= s.replace(/\s+/g, " ").trim();

    if(!clean) return "New chat";

    return clean;
    
}

export function toPhase(){

}