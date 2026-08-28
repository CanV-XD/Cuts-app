let pendingSnackbar: string | null = null;

export function setPendingSnackbar(message: string){
    pendingSnackbar = message;
}

export function consumePendingSnackbar(): string | null {
    const message = pendingSnackbar;
    pendingSnackbar = null;
    return message;
}