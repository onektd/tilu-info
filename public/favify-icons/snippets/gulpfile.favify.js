import gulp from 'gulp';

export function copyFavifyAssets() {
  return gulp
    .src('src/assets/{favicon*,apple-touch-icon.png,icon-*.png,site.webmanifest}', { encoding: false })
    .pipe(gulp.dest('dist/assets'));
}

export default gulp.series(copyFavifyAssets);