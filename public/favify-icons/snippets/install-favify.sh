# 1. Create public/assets directory and extract icons
mkdir -p public/assets
unzip -o favify-icons.zip "assets/*" -d public/

# 2. Verify extracted favicon and manifest files
ls -la public/assets