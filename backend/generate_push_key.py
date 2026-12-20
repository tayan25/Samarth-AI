"""Generate a new Web Push signing key outside the repository, without printing it."""
from pathlib import Path
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec


def generate(path):
    key = ec.generate_private_key(ec.SECP256R1())
    with path.open("xb") as target:
        path.chmod(0o600)
        target.write(key.private_bytes(serialization.Encoding.PEM,
                                       serialization.PrivateFormat.PKCS8,
                                       serialization.NoEncryption()))


if __name__ == "__main__":
    destination = Path.home() / "samarth-vapid.pem"
    generate(destination)
    print("VAPID_KEY_FILE=" + destination.as_posix())
